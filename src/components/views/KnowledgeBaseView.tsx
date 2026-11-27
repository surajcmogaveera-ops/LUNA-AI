import { useEffect, useState, type ChangeEvent } from 'react';
import { BookOpen, CloudDownload, Database, Search, Upload } from 'lucide-react';
import type { KnowledgeDocument, RetrievedChunk } from '../../types/mission.ts';
import { getAccessToken, googleSignIn } from '../../lib/firebase.ts';
import { downloadDriveFileText, listDriveFiles, type DriveFileSummary } from '../../lib/drive.ts';
import { TruthBadge } from '../common/TruthBadge.tsx';

interface ChunkSummary {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  source: string;
  version: string;
  page: number;
  section: string;
  text: string;
  hasEmbedding: boolean;
}

interface KnowledgeBaseViewProps {
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

export function KnowledgeBaseView({ onNotify }: KnowledgeBaseViewProps) {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [chunks, setChunks] = useState<ChunkSummary[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<RetrievedChunk[]>([]);
  const [searching, setSearching] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [docSource, setDocSource] = useState('Mission Operator Archive');
  const [docVersion, setDocVersion] = useState('v1.0');
  const [docLicense, setDocLicense] = useState('Public / Educational Review');

  // Google Drive Browser state
  const [driveFiles, setDriveFiles] = useState<DriveFileSummary[]>([]);
  const [loadingDrive, setLoadingDrive] = useState(false);
  const [driveConnected, setDriveConnected] = useState(Boolean(getAccessToken()));

  const loadDocs = async () => {
    try {
      const res = await fetch('/api/v1/knowledge/documents');
      const data = (await res.json()) as { documents: KnowledgeDocument[]; chunks: ChunkSummary[] };
      setDocuments(data.documents ?? []);
      setChunks(data.chunks ?? []);
      if (!selectedDocId && data.documents?.[0]) setSelectedDocId(data.documents[0].id);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      let rawText = '';
      let pdfBase64 = '';
      if (isPdf) {
        const buf = await file.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        pdfBase64 = btoa(bin);
      } else {
        rawText = await file.text();
      }

      const res = await fetch('/api/v1/knowledge/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: file.name.replace(/\.[^.]+$/, ''),
          source: docSource,
          version: docVersion,
          license: docLicense,
          mimeType: file.type || 'text/plain',
          rawText,
          pdfBase64,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      await loadDocs();
      setSelectedDocId(data.document.id);
      onNotify(`Ingested "${data.document.title}" (${data.document.chunkCount} chunks).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Document ingestion failed', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSearchTest = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/v1/knowledge/search?q=${encodeURIComponent(searchQuery.trim())}&topK=5`);
      const data = (await res.json()) as { chunks: RetrievedChunk[] };
      setSearchResults(data.chunks ?? []);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Retrieval test failed', 'error');
    } finally {
      setSearching(false);
    }
  };

  const handleConnectDriveAndList = async () => {
    setLoadingDrive(true);
    try {
      if (!getAccessToken()) {
        await googleSignIn(true);
      }
      setDriveConnected(Boolean(getAccessToken()));
      const files = await listDriveFiles();
      setDriveFiles(files);
      onNotify(`Loaded ${files.length} eligible mission files from Google Drive.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Google Drive connection failed', 'error');
    } finally {
      setLoadingDrive(false);
    }
  };

  const handleImportDriveFile = async (file: DriveFileSummary) => {
    setUploading(true);
    try {
      const { text, isPdf } = await downloadDriveFileText(file);
      const res = await fetch('/api/v1/knowledge/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: file.name,
          source: 'Google Drive Import',
          version: file.modifiedTime ? file.modifiedTime.slice(0, 10) : 'v1.0',
          license: 'Operator Google Drive File',
          mimeType: file.mimeType,
          rawText: isPdf ? '' : text,
          pdfBase64: isPdf ? text : '',
          driveFileId: file.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Drive import failed');
      await loadDocs();
      setSelectedDocId(data.document.id);
      onNotify(`Imported "${file.name}" into Knowledge Base RAG index.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Drive import failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const activeDoc = documents.find((d) => d.id === selectedDocId) ?? documents[0];
  const activeChunks = chunks.filter((c) => c.documentId === activeDoc?.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Knowledge Base & Hybrid RAG Index
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Ingest `.txt`, `.md`, `.csv`, `.json`, or `.pdf` mission documents or import from Google Drive. Chunks are indexed via <code>gemini-embedding-2</code> + BM25 lexical fallback.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950">
          <Upload className="h-3.5 w-3.5" />
          <span>{uploading ? 'Indexing...' : 'Upload Document'}</span>
          <input type="file" accept=".txt,.md,.csv,.json,.pdf" onChange={handleFileUpload} className="hidden" />
        </label>
      </div>

      {/* Upload Metadata + Google Drive Import */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-3">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
            Upload Provenance Metadata (Applied on Next Upload)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={docSource}
              onChange={(e) => setDocSource(e.target.value)}
              placeholder="Source"
              className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              value={docVersion}
              onChange={(e) => setDocVersion(e.target.value)}
              placeholder="Version"
              className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              value={docLicense}
              onChange={(e) => setDocLicense(e.target.value)}
              placeholder="License"
              className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-2.5 py-1.5 text-xs"
            />
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Hybrid Retrieval Tester</div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearchTest()}
                  placeholder="Test RAG query (e.g., Shackleton permanent shadow, 18 cm rover stop)..."
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
              <button
                type="button"
                disabled={searching}
                onClick={handleSearchTest}
                className="rounded border border-sky-600 px-3 py-1.5 text-xs font-medium text-sky-700 dark:text-cyan-400 hover:bg-sky-50 dark:hover:bg-cyan-950/30"
              >
                {searching ? 'Searching...' : 'Test Retrieve'}
              </button>
            </div>
            {searchResults.length > 0 && (
              <div className="max-h-44 overflow-y-auto space-y-1.5 pt-1">
                {searchResults.map((r) => (
                  <div key={r.chunkId} className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-2 text-xs">
                    <div className="flex justify-between font-mono text-[10px] text-sky-700 dark:text-cyan-400">
                      <span>{r.documentTitle} · {r.section}</span>
                      <span>Score {r.score} ({r.retrievalMethod})</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">{r.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Google Drive Import Panel */}
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Google Drive Mission Document Import
              </div>
              <div className="text-[11px] text-slate-500">
                Browse `.txt`, `.md`, `.csv`, `.json`, `.pdf`, or Google Docs from your Drive.
              </div>
            </div>
            <button
              type="button"
              disabled={loadingDrive}
              onClick={handleConnectDriveAndList}
              className="inline-flex items-center gap-1.5 rounded border border-emerald-500/50 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
            >
              <CloudDownload className="h-3.5 w-3.5" />
              {loadingDrive ? 'Loading...' : driveConnected ? 'Refresh Drive Files' : 'Connect & Browse Drive'}
            </button>
          </div>

          <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {driveFiles.length === 0 ? (
              <p className="py-6 text-center text-slate-500">
                Click &ldquo;Connect &amp; Browse Drive&rdquo; to authorize read access and list eligible documents.
              </p>
            ) : (
              driveFiles.map((df) => (
                <div key={df.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-slate-900 dark:text-slate-100">{df.name}</div>
                    <div className="font-mono text-[10px] text-slate-500">{df.mimeType}</div>
                  </div>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => handleImportDriveFile(df)}
                    className="shrink-0 rounded border border-sky-600 px-2.5 py-1 text-[11px] font-medium text-sky-700 dark:text-cyan-400 hover:bg-sky-50 dark:hover:bg-cyan-950/30"
                  >
                    Import to RAG
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Document Inventory + Chunk Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] divide-y divide-slate-100 dark:divide-slate-800 max-h-[420px] overflow-y-auto">
          {documents.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedDocId(d.id)}
              className={`w-full p-3.5 text-left ${
                d.id === activeDoc?.id ? 'bg-sky-50 dark:bg-cyan-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">{d.title}</span>
                <TruthBadge mode="SAMPLE" compact />
              </div>
              <div className="mt-1 font-mono text-[10px] text-slate-500">
                {d.source} · {d.version} · {d.chunkCount} chunks · {d.embeddingStatus}
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-3 max-h-[420px] overflow-y-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Database className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
              <span>Indexed Chunks — {activeDoc?.title}</span>
            </div>
            <span className="font-mono text-[11px] text-slate-500">{activeChunks.length} passages</span>
          </div>

          <div className="space-y-2.5">
            {activeChunks.map((c) => (
              <div key={c.chunkId} className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-3 text-xs">
                <div className="flex items-center justify-between font-mono text-[10px] text-sky-700 dark:text-cyan-400">
                  <span>{c.section} · p.{c.page}</span>
                  <span>{c.hasEmbedding ? 'GEMINI_EMBEDDED' : 'LEXICAL_READY'}</span>
                </div>
                <p className="mt-1.5 text-slate-700 dark:text-slate-300 leading-relaxed">{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
