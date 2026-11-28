import { GoogleGenAI, ThinkingLevel } from '@google/genai';

let clientInstance: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server. Please add a valid key in Settings > Secrets.');
  }
  if (!clientInstance) {
    clientInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'lunar-ai-server',
        },
      },
    });
  }
  return clientInstance;
}

export const ALLOWED_CHAT_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-4-carbon',
  'gemini-4-neon',
] as const;

export type AllowedChatModel = (typeof ALLOWED_CHAT_MODELS)[number];

export function formatGeminiError(err: unknown): { status: number; message: string; code: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, message: raw, code: 'MISSING_API_KEY' };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Gemini API quota or paid-tier model limit reached (429 RESOURCE_EXHAUSTED). Standard models (gemini-4-hydrogen, gemini-3.1-flash-lite) work on the free tier; paid-only models (gemini-4-carbon, gemini-4-neon, image/video generators) require a billing-enabled key in Settings > Secrets.',
      code: 'RESOURCE_EXHAUSTED',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API authentication error (403). Please verify GEMINI_API_KEY in Settings > Secrets.',
      code: 'PERMISSION_DENIED',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 404,
      message: `Requested Gemini model was not found or is unavailable in this environment: ${raw}`,
      code: 'MODEL_NOT_FOUND',
    };
  }
  return { status: 500, message: raw || 'Gemini API request failed', code: 'GEMINI_ERROR' };
}

export async function generateEmbedding(text: string): Promise<number[] | null> {
  try {
    const ai = getGeminiClient();
    const res = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: text.slice(0, 4000),
    });
    const values = res.embeddings?.[0]?.values;
    return Array.isArray(values) && values.length > 0 ? values : null;
  } catch {
    return null;
  }
}

export async function* streamLunaChat(params: {
  model: AllowedChatModel;
  systemInstruction: string;
  history: Array<{ role: 'user' | 'model'; text: string }>;
  userMessage: string;
  highThinking?: boolean;
}): AsyncGenerator<string, void, unknown> {
  const ai = getGeminiClient();
  const contents = [
    ...params.history.slice(-12).map((h) => ({
      role: h.role,
      parts: [{ text: h.text }],
    })),
    {
      role: 'user' as const,
      parts: [{ text: params.userMessage }],
    },
  ];

  const config: Record<string, unknown> = {
    systemInstruction: params.systemInstruction,
  };

  if (params.model === 'gemini-4-carbon' && params.highThinking) {
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
  } else if (params.model === 'gemini-3.1-flash-lite') {
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
  }

  const stream = await ai.models.generateContentStream({
    model: params.model,
    contents,
    config,
  });

  for await (const chunk of stream) {
    if (chunk.text) {
      yield chunk.text;
    }
  }
}

export async function transcribeAudioBuffer(base64Data: string, mimeType: string): Promise<string> {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-transcribe',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        { text: 'Transcribe this mission operator audio accurately. Return only the clean transcription.' },
      ],
    },
  });
  return (response.text ?? '').trim();
}

export async function analyzeMediaMultimodal(params: {
  base64Data: string;
  mimeType: string;
  prompt: string;
  model?: 'gemini-4-neon' | 'gemini-4-hydrogen';
}): Promise<string> {
  const ai = getGeminiClient();
  const model = params.model ?? 'gemini-4-neon';
  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: params.base64Data,
          },
        },
        {
          text:
            params.prompt +
            '\n\nScientific integrity rule: Describe only directly observable visual/temporal features. Clearly separate direct observations from interpretations, and state unknowns where resolution or lighting limits visibility.',
        },
      ],
    },
  });
  return (response.text ?? '').trim();
}

export async function generateImageWithAspectRatio(params: {
  prompt: string;
  aspectRatio: '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '9:16' | '16:9' | '21:9';
  quality: 'standard' | 'studio';
}): Promise<{ dataUrl: string; model: string; text: string }> {
  const ai = getGeminiClient();
  const model = params.quality === 'studio' ? 'gemini-3-pro-image' : 'gemini-nano-banana-2.1';
  const interaction = await ai.interactions.create({
    model,
    input: params.prompt,
    response_modalities: ['image', 'text'],
    generation_config: {
      image_config: {
        aspect_ratio: params.aspectRatio,
        image_size: '1K',
      },
    },
  });

  let dataUrl = '';
  let text = '';
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      const img = step.content?.find((c) => c.type === 'image');
      if (img && img.data) {
        dataUrl = `data:${img.mime_type || 'image/png'};base64,${img.data}`;
      }
      const txt = step.content?.find((c) => c.type === 'text');
      if (txt && txt.text) {
        text += txt.text;
      }
    }
  }
  if (!dataUrl && interaction.output_image?.data) {
    dataUrl = `data:${interaction.output_image.mime_type || 'image/png'};base64,${interaction.output_image.data}`;
  }
  if (!dataUrl) {
    throw new Error('Image generation completed without returning image bytes.');
  }
  return { dataUrl, model, text };
}

export async function generateVideoFromText(params: {
  prompt: string;
  aspectRatio: '16:9' | '9:16';
  duration?: '5s' | '8s' | '10s';
}): Promise<{ dataUrl: string; model: string }> {
  const ai = getGeminiClient();
  const interaction = await ai.interactions.create(
    {
      model: 'gemini-omni-1.2-flash',
      input: params.prompt,
      background: false,
      store: false,
      stream: false,
      response_format: {
        type: 'video',
        aspect_ratio: params.aspectRatio,
        duration: params.duration ?? '6s',
        resolution: '720p',
      },
    },
    { timeout: 300000 }
  );

  const videoPart = interaction.output_video;
  if (videoPart?.data) {
    return {
      dataUrl: `data:${videoPart.mime_type || 'video/mp4'};base64,${videoPart.data}`,
      model: 'gemini-omni-1.2-flash',
    };
  }
  if (videoPart?.uri) {
    return {
      dataUrl: videoPart.uri,
      model: 'gemini-omni-1.2-flash',
    };
  }
  throw new Error('Video generation completed without returning a video payload.');
}
