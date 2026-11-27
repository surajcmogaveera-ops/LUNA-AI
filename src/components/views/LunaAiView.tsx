import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Bot,
  Check,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Mic,
  MicOff,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Square,
} from 'lucide-react';
import type { LunaConversation, RetrievedChunk } from '../../types/mission.ts';
import { TruthBadge } from '../common/TruthBadge.tsx';

interface LunaAiViewProps {
  initialPrompt?: string;
  onClearInitialPrompt?: () => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

const SUGGESTED_PROMPTS = [
  'Why is Shackleton Crater cell B3 marked UNKNOWN while cell A4 is OBSTACLE ANNOTATED?',
  'Explain the current NOAA GOES X-ray flux and logarithmic A/B/C/M/X scale without claiming flare prediction.',
  'Review the 2021 LRO / Chandrayaan-2 conjunction archive and list its unavailable fields.',
  'What two firmware safety invariants govern the ESP32 tabletop rover, and why can LUNA AI not move the motors?',
];

const ASPECT_RATIOS = ['1:1', '2:3', '3:2', '3:4', '4:3', '9:16', '16:9', '21:9'] as const;

export function LunaAiView({ initialPrompt, onClearInitialPrompt, onNotify }: LunaAiViewProps) {
  const [tab, setTab] = useState<'chat' | 'studio'>('chat');
  const [conversations, setConversations] = useState<LunaConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>('');
  const [convSearch, setConvSearch] = useState('');
  const [input, setInput] = useState('');
  const [model, setModel] = useState<'gemini-4-hydrogen' | 'gemini-3.1-flash-lite' | 'gemini-4-carbon' | 'gemini-4-neon'>(
    'gemini-4-hydrogen'
  );
  const [highThinking, setHighThinking] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [activeCitations, setActiveCitations] = useState<RetrievedChunk[]>([]);
  const [inspectedCitations, setInspectedCitations] = useState<RetrievedChunk[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Multimodal Studio state
  const [mediaFileData, setMediaFileData] = useState<{ base64: string; mimeType: string; name: string; kind: 'image' | 'video' } | null>(null);
  const [mediaPrompt, setMediaPrompt] = useState('Identify surface morphology, shadows, or potential obstacles visible in this frame.');
  const [mediaAnalysis, setMediaAnalysis] = useState('');
  const [analyzingMedia, setAnalyzingMedia] = useState(false);

  const [genImgPrompt, setGenImgPrompt] = useState(
    'Scientific lunar south pole crater rim visualization under low-angle solar grazing illumination, realistic regolith texture'
  );
  const [genImgRatio, setGenImgRatio] = useState<(typeof ASPECT_RATIOS)[number]>('16:9');
  const [genImgQuality, setGenImgQuality] = useState<'standard' | 'studio'>('standard');
  const [genImgResult, setGenImgResult] = useState<{ dataUrl: string; model: string } | null>(null);
  const [generatingImg, setGeneratingImg] = useState(false);

  const [genVidPrompt, setGenVidPrompt] = useState(
    'Slow orbital flyover above a sunlit lunar crater rim with dramatic horizon shadows, scientific visualization'
  );
  const [genVidRatio, setGenVidRatio] = useState<'16:9' | '9:16'>('16:9');
  const [genVidResult, setGenVidResult] = useState<{ dataUrl: string; model: string } | null>(null);
  const [generatingVid, setGeneratingVid] = useState(false);

  useEffect(() => {
    fetch('/api/v1/conversations')
      .then((r) => r.json())
      .then((d: { conversations: LunaConversation[] }) => {
        setConversations(d.conversations ?? []);
        if (d.conversations?.[0]) {
          setActiveConvId(d.conversations[0].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (initialPrompt) {
      setTab('chat');
      setInput(initialPrompt);
      onClearInitialPrompt?.();
    }
  }, [initialPrompt, onClearInitialPrompt]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversations, streamingText]);

  const activeConv = conversations.find((c) => c.id === activeConvId) ?? conversations[0];
  const filteredConvs = conversations.filter(
    (c) => !convSearch.trim() || c.title.toLowerCase().includes(convSearch.toLowerCase())
  );

  const handleNewConversation = async () => {
    const res = await fetch('/api/v1/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, title: 'New Mission Analysis' }),
    });
    if (res.ok) {
      const data = (await res.json()) as { conversation: LunaConversation };
      setConversations((prev) => [data.conversation, ...prev]);
      setActiveConvId(data.conversation.id);
      setInspectedCitations([]);
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || streaming) return;
    if (!overrideText) setInput('');

    setStreaming(true);
    setStreamingText('');
    setActiveCitations([]);

    const controller = new AbortController();
    abortRef.current = controller;

    // Optimistically show user message
    const tempUserMsg = {
      id: `temp-u-${Date.now()}`,
      role: 'user' as const,
      content: text,
      timestamp: new Date().toISOString(),
    };
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConv?.id ? { ...c, messages: [...c.messages, tempUserMsg] } : c))
    );

    try {
      const res = await fetch('/api/v1/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: activeConv?.id,
          message: text,
          model,
          highThinking: model === 'gemini-4-carbon' ? highThinking : false,
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: 'Chat request failed' }));
        throw new Error(err.error || 'Chat request failed');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const ev of events) {
          const line = ev.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          const payload = JSON.parse(jsonStr);
          if (payload.type === 'citations') {
            setActiveCitations(payload.citations ?? []);
            setInspectedCitations(payload.citations ?? []);
          } else if (payload.type === 'chunk') {
            setStreamingText((prev) => prev + payload.text);
          } else if (payload.type === 'error') {
            onNotify(payload.error, 'error');
          } else if (payload.type === 'done') {
            // Refresh conversations cleanly from server
            const listRes = await fetch('/api/v1/conversations');
            if (listRes.ok) {
              const listData = (await listRes.json()) as { conversations: LunaConversation[] };
              setConversations(listData.conversations);
              if (payload.conversationId) setActiveConvId(payload.conversationId);
            }
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        onNotify(err instanceof Error ? err.message : 'Streaming failed', 'error');
      }
    } finally {
      setStreaming(false);
      setStreamingText('');
      abortRef.current = null;
    }
  };

  const toggleVoiceRecording = async () => {
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
          reader.readAsDataURL(blob);
        });
        try {
          const res = await fetch('/api/v1/media/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ base64Data: base64, mimeType: blob.type || 'audio/webm' }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Transcription failed');
          if (data.transcript) {
            setInput((prev) => (prev ? `${prev} ${data.transcript}` : data.transcript));
            onNotify('Transcribed operator voice note via Gemini 3.5 Transcribe.');
          }
        } catch (err) {
          onNotify(err instanceof Error ? err.message : 'Voice transcription failed', 'error');
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Microphone permission unavailable', 'error');
    }
  };

  const handleUploadStudioMedia = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) {
      onNotify('Select an image or short video file.', 'error');
      return;
    }
    const base64 = await new Promise<string>((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1] || '');
      r.readAsDataURL(file);
    });
    setMediaFileData({ base64, mimeType: file.type, name: file.name, kind: isImage ? 'image' : 'video' });
    setMediaAnalysis('');
    e.target.value = '';
  };

  const runMediaAnalysis = async () => {
    if (!mediaFileData) return;
    setAnalyzingMedia(true);
    try {
      const endpoint = mediaFileData.kind === 'image' ? '/api/v1/media/analyze-image' : '/api/v1/media/analyze-video';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base64Data: mediaFileData.base64,
          mimeType: mediaFileData.mimeType,
          prompt: mediaPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed');
      setMediaAnalysis(data.analysis);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Multimodal analysis failed', 'error');
    } finally {
      setAnalyzingMedia(false);
    }
  };

  const runImageGen = async () => {
    setGeneratingImg(true);
    try {
      const res = await fetch('/api/v1/media/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: genImgPrompt, aspectRatio: genImgRatio, quality: genImgQuality }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Image generation failed');
      setGenImgResult({ dataUrl: data.dataUrl, model: data.model });
      onNotify('Generated synthetic mission illustration (labeled SIMULATED).');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Image generation failed', 'error');
    } finally {
      setGeneratingImg(false);
    }
  };

  const runVideoGen = async () => {
    setGeneratingVid(true);
    try {
      const res = await fetch('/api/v1/media/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: genVidPrompt, aspectRatio: genVidRatio, duration: '5s' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Video generation failed');
      setGenVidResult({ dataUrl: data.dataUrl, model: data.model });
      onNotify('Generated synthetic visualization clip (labeled SIMULATED).');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Video generation failed', 'error');
    } finally {
      setGeneratingVid(false);
    }
  };

  const handleExportMarkdown = () => {
    if (!activeConv) return;
    const md = activeConv.messages.map((m) => `### ${m.role.toUpperCase()} (${m.timestamp})\n\n${m.content}\n`).join('\n---\n\n');
    const blob = new Blob([`# ${activeConv.title}\n\n${md}`], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeConv.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div>
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-violet-500" />
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              LUNA AI · Grounded Mission Intelligence & Multimodal Studio
            </h1>
            <TruthBadge mode="PRELIMINARY" compact />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Streaming RAG synthesis grounded in Knowledge Base passages and live workspace telemetry. Advisory only—barred from rover motor control.
          </p>
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`rounded-sm border px-3 py-1.5 text-xs font-medium ${
              tab === 'chat'
                ? 'border-sky-600 bg-sky-500/15 text-sky-700 dark:border-cyan-400 dark:text-cyan-300'
                : 'border-slate-300 dark:border-slate-700'
            }`}
          >
            RAG Research Chat
          </button>
          <button
            type="button"
            onClick={() => setTab('studio')}
            className={`rounded-sm border px-3 py-1.5 text-xs font-medium ${
              tab === 'studio'
                ? 'border-sky-600 bg-sky-500/15 text-sky-700 dark:border-cyan-400 dark:text-cyan-300'
                : 'border-slate-300 dark:border-slate-700'
            }`}
          >
            Multimodal Media Lab
          </button>
        </div>
      </div>

      {tab === 'chat' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Conversation History Sidebar */}
          <div className="lg:col-span-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3 flex flex-col gap-3 max-h-[640px]">
            <button
              type="button"
              onClick={handleNewConversation}
              className="flex items-center justify-center gap-1.5 rounded border border-sky-600 bg-sky-600 py-1.5 text-xs font-medium text-white hover:bg-sky-700 dark:border-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" /> New Analysis Session
            </button>

            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={convSearch}
                onChange={(e) => setConvSearch(e.target.value)}
                placeholder="Filter sessions..."
                className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] pl-7 pr-2.5 py-1 text-xs"
              />
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredConvs.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveConvId(c.id)}
                  className={`w-full py-2.5 px-2 text-left rounded-sm transition-colors ${
                    c.id === activeConv?.id ? 'bg-sky-50 dark:bg-cyan-950/35' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">{c.title}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-slate-500">
                    {c.model} · {c.messages.length} msgs
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Chat Thread */}
          <div className="lg:col-span-6 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] flex flex-col h-[640px]">
            {/* Model Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value as typeof model)}
                  className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-2 py-1 font-mono text-[11px]"
                >
                  <option value="gemini-4-hydrogen">gemini-4-hydrogen (Balanced Default)</option>
                  <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite (Low Latency)</option>
                  <option value="gemini-4-carbon">gemini-4-carbon (Deep Reasoning · Paid Key)</option>
                  <option value="gemini-4-neon">gemini-4-neon (Multimodal · Paid Key)</option>
                </select>
                {model === 'gemini-4-carbon' && (
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-mono">
                    <input type="checkbox" checked={highThinking} onChange={(e) => setHighThinking(e.target.checked)} />
                    High Thinking
                  </label>
                )}
              </div>

              <button
                type="button"
                onClick={handleExportMarkdown}
                className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Download className="h-3 w-3" /> MD
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {(!activeConv || activeConv.messages.length === 0) && (
                <div className="space-y-3">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Suggested Grounded Evidence Queries:
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {SUGGESTED_PROMPTS.map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => sendMessage(sp)}
                        className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-2.5 text-left text-xs text-slate-700 dark:text-slate-300 hover:border-cyan-400"
                      >
                        {sp}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeConv?.messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded border p-3.5 text-xs ${
                    m.role === 'user'
                      ? 'ml-6 border-sky-500/30 bg-sky-50/70 dark:bg-cyan-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16]'
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[10px] text-slate-500">
                    <span>
                      {m.role === 'user' ? 'OPERATOR' : `LUNA AI · ${m.model || model}`}
                      {m.thinkingMode ? ' · THINKING HIGH' : ''}
                      {m.latencyMs ? ` · ${m.latencyMs}ms` : ''}
                    </span>
                    <div className="flex items-center gap-2">
                      {m.citations && m.citations.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setInspectedCitations(m.citations ?? [])}
                          className="text-sky-700 dark:text-cyan-400 hover:underline"
                        >
                          {m.citations.length} Citations
                        </button>
                      )}
                      {m.role === 'assistant' && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(m.content);
                            setCopiedId(m.id);
                            setTimeout(() => setCopiedId(null), 1500);
                          }}
                          className="hover:text-slate-800 dark:hover:text-slate-200"
                          title="Copy"
                        >
                          {copiedId === m.id ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="prose prose-xs dark:prose-invert max-w-none leading-relaxed">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                  </div>
                </div>
              ))}

              {streaming && (
                <div className="rounded border border-violet-500/40 bg-slate-50 dark:bg-[#050b16] p-3.5 text-xs">
                  <div className="mb-1.5 font-mono text-[10px] text-violet-500">
                    LUNA AI STREAMING ({model}) · {activeCitations.length} RAG passages retrieved
                  </div>
                  <div className="prose prose-xs dark:prose-invert max-w-none leading-relaxed">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamingText || 'Retrieving telemetry & passages...'}</ReactMarkdown>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Composer */}
            <div className="border-t border-slate-200 dark:border-slate-800 p-3 flex items-end gap-2">
              <button
                type="button"
                onClick={toggleVoiceRecording}
                title="Dictate query with Gemini 3.5 Transcribe"
                className={`rounded border p-2 ${
                  recording
                    ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {recording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Ask LUNA AI about terrain cells, NOAA X-ray flux, historical conjunctions, or RAG documents..."
                className="flex-1 resize-none rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-3 py-2 text-xs focus:outline-none focus:border-cyan-400"
              />
              {streaming ? (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="rounded border border-rose-500 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-300"
                >
                  <Square className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => sendMessage()}
                  disabled={!input.trim()}
                  className="rounded bg-sky-600 px-3 py-2 text-xs font-medium text-white hover:bg-sky-700 disabled:opacity-40 dark:bg-cyan-500 dark:text-slate-950"
                >
                  <Send className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Retrieval Inspection Panel */}
          <div className="lg:col-span-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3.5 max-h-[640px] overflow-y-auto space-y-3">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">RAG Retrieval Inspector</div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Grounded Source Passages ({inspectedCitations.length})
              </h2>
            </div>

            {inspectedCitations.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Submit a query or click Citations on an AI response to inspect the exact retrieved chunks, scores, and retrieval mode.
              </p>
            ) : (
              <div className="space-y-2.5">
                {inspectedCitations.map((c) => (
                  <div key={c.chunkId} className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-2.5 text-xs">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{c.documentTitle}</div>
                    <div className="mt-0.5 font-mono text-[10px] text-sky-700 dark:text-cyan-400">
                      {c.section} · p.{c.page} · Score {c.score}
                    </div>
                    <div className="mt-0.5 font-mono text-[9px] text-slate-500">{c.retrievalMethod}</div>
                    <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-300 line-clamp-5">{c.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Multimodal Media Lab */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Image & Video Understanding (gemini-4-neon) */}
          <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-sm font-semibold">
                <Sparkles className="h-4 w-4 text-violet-500" />
                Image / Video Understanding
              </div>
              <TruthBadge mode="PRELIMINARY" compact />
            </div>
            <p className="text-xs text-slate-500">
              Analyze uploaded lunar/rover imagery or short video via <code>gemini-4-neon</code>.
            </p>
            <input type="file" accept="image/*,video/*" onChange={handleUploadStudioMedia} className="block w-full text-xs" />
            {mediaFileData && (
              <div className="font-mono text-[11px] text-sky-700 dark:text-cyan-400">
                Loaded: {mediaFileData.name} ({mediaFileData.kind})
              </div>
            )}
            <textarea
              rows={2}
              value={mediaPrompt}
              onChange={(e) => setMediaPrompt(e.target.value)}
              className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] p-2 text-xs"
            />
            <button
              type="button"
              disabled={!mediaFileData || analyzingMedia}
              onClick={runMediaAnalysis}
              className="w-full rounded bg-sky-600 py-2 text-xs font-medium text-white hover:bg-sky-700 disabled:opacity-40"
            >
              {analyzingMedia ? 'Analyzing Media...' : 'Run Multimodal Analysis'}
            </button>
            {mediaAnalysis && (
              <div className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-2.5 text-xs max-h-52 overflow-y-auto">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{mediaAnalysis}</ReactMarkdown>
              </div>
            )}
          </div>

          {/* Aspect-Ratio Image Generator */}
          <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-sm font-semibold">
                <ImageIcon className="h-4 w-4 text-cyan-500" />
                Mission Illustration Generator
              </div>
              <TruthBadge mode="SIMULATED" compact />
            </div>
            <p className="text-xs text-slate-500">
              Generate synthetic mission illustrations via <code>gemini-nano-banana-2.1</code> / <code>gemini-3-pro-image</code>.
            </p>
            <textarea
              rows={3}
              value={genImgPrompt}
              onChange={(e) => setGenImgPrompt(e.target.value)}
              className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] p-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={genImgRatio}
                onChange={(e) => setGenImgRatio(e.target.value as (typeof ASPECT_RATIOS)[number])}
                className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-2 py-1.5 text-xs font-mono"
              >
                {ASPECT_RATIOS.map((r) => (
                  <option key={r} value={r}>
                    Aspect {r}
                  </option>
                ))}
              </select>
              <select
                value={genImgQuality}
                onChange={(e) => setGenImgQuality(e.target.value as 'standard' | 'studio')}
                className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-2 py-1.5 text-xs font-mono"
              >
                <option value="standard">Nano Banana 2.1</option>
                <option value="studio">Gemini 3 Pro Image</option>
              </select>
            </div>
            <button
              type="button"
              disabled={generatingImg}
              onClick={runImageGen}
              className="w-full flex items-center justify-center gap-1.5 rounded bg-violet-600 py-2 text-xs font-medium text-white hover:bg-violet-700 disabled:opacity-40"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${generatingImg ? 'animate-spin' : ''}`} />
              {generatingImg ? 'Generating...' : 'Generate Image'}
            </button>
            {genImgResult && (
              <div className="space-y-1.5">
                <img src={genImgResult.dataUrl} alt="Generated mission illustration" className="w-full rounded border border-slate-700" />
                <div className="font-mono text-[10px] text-slate-500">Model: {genImgResult.model} · SIMULATED</div>
              </div>
            )}
          </div>

          {/* Text-to-Video Generator */}
          <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-sm font-semibold">
                <Film className="h-4 w-4 text-amber-500" />
                Mission Visualization Video
              </div>
              <TruthBadge mode="SIMULATED" compact />
            </div>
            <p className="text-xs text-slate-500">
              Generate short synthetic mission animations via <code>gemini-omni-1.2-flash</code> Interactions API.
            </p>
            <textarea
              rows={3}
              value={genVidPrompt}
              onChange={(e) => setGenVidPrompt(e.target.value)}
              className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] p-2 text-xs"
            />
            <select
              value={genVidRatio}
              onChange={(e) => setGenVidRatio(e.target.value as '16:9' | '9:16')}
              className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-2 py-1.5 text-xs font-mono"
            >
              <option value="16:9">16:9 Landscape</option>
              <option value="9:16">9:16 Portrait</option>
            </select>
            <button
              type="button"
              disabled={generatingVid}
              onClick={runVideoGen}
              className="w-full rounded bg-amber-600 py-2 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-40"
            >
              {generatingVid ? 'Rendering Video (may take ~1 min)...' : 'Generate Visualization Clip'}
            </button>
            {genVidResult && (
              <div className="space-y-1.5">
                <video src={genVidResult.dataUrl} controls className="w-full rounded border border-slate-700" />
                <div className="font-mono text-[10px] text-slate-500">Model: {genVidResult.model} · SIMULATED</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
