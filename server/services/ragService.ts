import type { KnowledgeDocument, RetrievedChunk } from '../../src/types/mission.ts';
import { generateEmbedding } from './geminiService.ts';
import { addActivity, addAuditLog, getStore, saveStore, type DocumentChunkRecord } from './store.ts';

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9.\-_°\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function lexicalScore(queryTokens: string[], text: string): number {
  if (queryTokens.length === 0) return 0;
  const docTokens = tokenize(text);
  if (docTokens.length === 0) return 0;
  const tf = new Map<string, number>();
  for (const t of docTokens) {
    tf.set(t, (tf.get(t) ?? 0) + 1);
  }
  let hits = 0;
  let weighted = 0;
  for (const qt of queryTokens) {
    const count = tf.get(qt) ?? 0;
    if (count > 0) {
      hits++;
      weighted += 1 + Math.log(count);
    }
  }
  const coverage = hits / queryTokens.length;
  return Math.min(1, coverage * 0.65 + (weighted / (queryTokens.length * 2.5)) * 0.35);
}

export function chunkDocumentText(
  text: string,
  documentId: string,
  documentTitle: string,
  source: string,
  version: string
): DocumentChunkRecord[] {
  const clean = text.replace(/\r\n/g, '\n').trim();
  const lines = clean.split('\n');
  const chunks: DocumentChunkRecord[] = [];
  let currentSection = 'General';
  let buffer: string[] = [];
  let chunkIndex = 1;

  const flush = () => {
    const joined = buffer.join(' ').replace(/\s+/g, ' ').trim();
    if (joined.length < 25) {
      buffer = [];
      return;
    }
    // Split long buffers into ~900-char overlapping passages
    const maxLen = 900;
    const overlap = 150;
    let cursor = 0;
    while (cursor < joined.length) {
      const slice = joined.slice(cursor, cursor + maxLen).trim();
      if (slice.length >= 20) {
        chunks.push({
          chunkId: `${documentId}-c${chunkIndex}`,
          documentId,
          documentTitle,
          source,
          version,
          page: Math.max(1, Math.ceil(chunkIndex / 2)),
          section: currentSection,
          text: slice,
          embedding: null,
        });
        chunkIndex++;
      }
      if (cursor + maxLen >= joined.length) break;
      cursor += maxLen - overlap;
    }
    buffer = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/) || trimmed.match(/^(\d+\.\s+[A-Z][^\n]{3,70})$/);
    if (headingMatch) {
      flush();
      currentSection = headingMatch[1].slice(0, 90);
    } else if (trimmed.length === 0 && buffer.join(' ').length > 500) {
      flush();
    } else if (trimmed.length > 0) {
      buffer.push(trimmed);
    }
  }
  flush();

  if (chunks.length === 0 && clean.length > 0) {
    chunks.push({
      chunkId: `${documentId}-c1`,
      documentId,
      documentTitle,
      source,
      version,
      page: 1,
      section: 'Document Content',
      text: clean.slice(0, 1200),
      embedding: null,
    });
  }
  return chunks;
}

export async function ingestDocument(params: {
  title: string;
  source: string;
  version: string;
  license: string;
  mimeType: string;
  rawText: string;
  driveFileId?: string;
}): Promise<KnowledgeDocument> {
  const store = getStore();
  const sanitizedTitle = params.title.trim().slice(0, 180);
  const sanitizedText = params.rawText.replace(/\0/g, '').trim();
  if (!sanitizedTitle || sanitizedText.length < 20) {
    throw new Error('Document title and at least 20 characters of readable text are required.');
  }

  const docId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const newChunks = chunkDocumentText(sanitizedText, docId, sanitizedTitle, params.source, params.version);

  let embeddedCount = 0;
  for (const chunk of newChunks.slice(0, 16)) {
    const vec = await generateEmbedding(chunk.text);
    if (vec) {
      chunk.embedding = vec;
      embeddedCount++;
    }
  }

  const doc: KnowledgeDocument = {
    id: docId,
    title: sanitizedTitle,
    source: params.source || 'Operator Upload',
    version: params.version || 'v1.0',
    license: params.license || 'Unspecified / Educational Review',
    uploadedAt: new Date().toISOString(),
    mimeType: params.mimeType || 'text/plain',
    chunkCount: newChunks.length,
    embeddingStatus: embeddedCount > 0 ? 'EMBEDDED_GEMINI' : 'LEXICAL_FALLBACK',
    wordCount: sanitizedText.split(/\s+/).length,
    summary: sanitizedText.slice(0, 200).replace(/\s+/g, ' ') + '...',
    driveFileId: params.driveFileId,
  };

  store.documents.unshift(doc);
  store.chunks.push(...newChunks);
  saveStore();

  addActivity('Knowledge Base', doc.source, `Ingested "${doc.title}" (${doc.chunkCount} chunks, ${doc.embeddingStatus}).`, 'SAMPLE');
  addAuditLog('DOCUMENT_INGESTED', 'Knowledge Base', `Ingested ${doc.id} with ${doc.chunkCount} chunks.`);
  return doc;
}

export async function searchKnowledge(params: {
  query: string;
  topK?: number;
  documentId?: string;
  sourceFilter?: string;
}): Promise<{ chunks: RetrievedChunk[]; rewrittenQuery: string }> {
  const store = getStore();
  const topK = Math.min(Math.max(params.topK ?? 4, 1), 10);
  const rewrittenQuery = params.query.trim();
  const queryTokens = tokenize(rewrittenQuery);

  let candidates = store.chunks;
  if (params.documentId) {
    candidates = candidates.filter((c) => c.documentId === params.documentId);
  }
  if (params.sourceFilter) {
    const f = params.sourceFilter.toLowerCase();
    candidates = candidates.filter((c) => c.source.toLowerCase().includes(f));
  }

  // Lazy-embed seed chunks if any lack embeddings and API key is present
  const hasAnyEmbeddings = candidates.some((c) => Array.isArray(c.embedding));
  let queryVec: number[] | null = null;
  if (hasAnyEmbeddings || process.env.GEMINI_API_KEY) {
    queryVec = await generateEmbedding(rewrittenQuery);
    if (queryVec) {
      for (const c of candidates) {
        if (!c.embedding) {
          const vec = await generateEmbedding(c.text);
          if (vec) {
            c.embedding = vec;
            const doc = store.documents.find((d) => d.id === c.documentId);
            if (doc) doc.embeddingStatus = 'EMBEDDED_GEMINI';
          }
        }
      }
      saveStore();
    }
  }

  const scored: RetrievedChunk[] = candidates.map((c) => {
    const lex = lexicalScore(queryTokens, `${c.documentTitle} ${c.section} ${c.text}`);
    let sem = 0;
    let method: RetrievedChunk['retrievalMethod'] = 'BM25_LEXICAL_FALLBACK';
    if (queryVec && c.embedding) {
      sem = Math.max(0, cosineSimilarity(queryVec, c.embedding));
      method = 'HYBRID_GEMINI_EMBEDDING';
    }
    const finalScore = method === 'HYBRID_GEMINI_EMBEDDING' ? sem * 0.65 + lex * 0.35 : lex;
    return {
      chunkId: c.chunkId,
      documentId: c.documentId,
      documentTitle: c.documentTitle,
      source: c.source,
      version: c.version,
      page: c.page,
      section: c.section,
      text: c.text,
      score: Number(finalScore.toFixed(4)),
      retrievalMethod: method,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return {
    chunks: scored.slice(0, topK).filter((c) => c.score > 0.05),
    rewrittenQuery,
  };
}
