import { useEffect, useState } from 'react';
import { ArrowRight, Compass, FileText, Search, Sparkles, X } from 'lucide-react';
import type { NavSection } from '../../types/mission.ts';

interface SearchResultItem {
  type: string;
  id: string;
  title: string;
  subtitle: string;
  section: string;
  badge: string;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (section: NavSection) => void;
  onSelectAiPrompt?: (prompt: string) => void;
}

const QUICK_COMMANDS: Array<{ label: string; keywords: string; section: NavSection; hint: string; pillar: string }> = [
  { label: 'Mission Overview Workspace', keywords: 'home dashboard overview', section: 'overview', hint: 'Overview', pillar: '01. Command Center' },
  { label: 'Mission Analytics (Progress, Fuel & +24h Projection)', keywords: 'analytics charts progress fuel propellant telemetry trends recharts projection', section: 'analytics', hint: 'Charts', pillar: '01. Command Center' },
  { label: 'Mission Scenario Simulator', keywords: 'scenario simulator compare', section: 'simulator', hint: 'Sim', pillar: '01. Command Center' },
  { label: 'Lunar Terrain Intelligence & Analog Map', keywords: 'terrain crater shackleton map 3d shadow', section: 'terrain', hint: 'Terrain', pillar: '02. Scientific Domains' },
  { label: 'Solar Activity Intelligence (NOAA GOES)', keywords: 'solar flare noaa goes xray flux blackout', section: 'solar', hint: 'Solar', pillar: '02. Scientific Domains' },
  { label: 'Orbital Conjunction & Debris Tracking', keywords: 'orbital conjunction lro capstone debris kepler', section: 'orbital', hint: 'Orbital', pillar: '02. Scientific Domains' },
  { label: 'Tabletop Rover Operations', keywords: 'rover esp32 ultrasonic camera stop', section: 'rover', hint: 'Hardware', pillar: '02. Scientific Domains' },
  { label: 'LUNA AI & Multimodal Studio', keywords: 'luna ai chat gemini rag image video voice', section: 'luna-ai', hint: 'AI', pillar: '03. AI & Evidence' },
  { label: 'Knowledge Base & Google Drive Sync', keywords: 'knowledge rag document drive upload', section: 'knowledge', hint: 'RAG', pillar: '03. AI & Evidence' },
  { label: 'Evidence Explorer & Provenance Graph', keywords: 'evidence provenance graph trace', section: 'evidence', hint: 'Trace', pillar: '03. AI & Evidence' },
  { label: 'Mission Report Generator (PDF / CSV)', keywords: 'report pdf brief export drive', section: 'reports', hint: 'Export', pillar: '03. AI & Evidence' },
  { label: 'Data Sources & Validation Health', keywords: 'data sources health refresh', section: 'data-sources', hint: 'Health', pillar: '04. Operations' },
  { label: 'System Monitoring & Alert Center', keywords: 'monitoring alerts audit log', section: 'monitoring', hint: 'Alerts', pillar: '04. Operations' },
  { label: 'Settings & Account Authentication', keywords: 'settings theme sign in dark light', section: 'settings', hint: 'Config', pillar: '04. Operations' },
];

export function CommandPalette({ open, onClose, onNavigate, onSelectAiPrompt }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      return;
    }
  }, [open]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || !open) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/v1/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = (await res.json()) as { results?: SearchResultItem[] };
          setResults(data.results ?? []);
        }
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const qLower = query.trim().toLowerCase();
  const filteredNav = QUICK_COMMANDS.filter(
    (c) =>
      !qLower ||
      c.label.toLowerCase().includes(qLower) ||
      c.keywords.toLowerCase().includes(qLower) ||
      c.pillar.toLowerCase().includes(qLower)
  );

  const groupedNav = filteredNav.reduce<Record<string, typeof filteredNav>>((acc, item) => {
    if (!acc[item.pillar]) acc[item.pillar] = [];
    acc[item.pillar].push(item);
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/70 pt-20 px-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0a1424] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
          <Search className="h-4 w-4 text-sky-600 dark:text-cyan-400 shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search craters, flares, orbital IDs, documents, alerts, or jump to module..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[440px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          {query.trim().length > 3 && onSelectAiPrompt && (
            <button
              type="button"
              onClick={() => {
                onSelectAiPrompt(query.trim());
                onNavigate('luna-ai');
                onClose();
              }}
              className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-sky-50 dark:hover:bg-cyan-950/30"
            >
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 text-violet-500" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Ask LUNA AI: &ldquo;{query.trim()}&rdquo;
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Route question with RAG citations &amp; live mission telemetry
                  </div>
                </div>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            </button>
          )}

          {results.length > 0 && (
            <div className="py-1">
              <div className="px-4 py-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Indexed Mission Evidence ({results.length})
              </div>
              {results.map((item) => (
                <button
                  key={`${item.type}-${item.id}`}
                  type="button"
                  onClick={() => {
                    onNavigate(item.section as NavSection);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">{item.title}</div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">{item.subtitle}</div>
                    </div>
                  </div>
                  <span className="ml-3 shrink-0 font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
                    {item.badge}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="py-1">
            {loading && (
              <div className="px-4 py-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Searching workspace...
              </div>
            )}
            {Object.entries(groupedNav).map(([pillar, items]) => (
              <div key={pillar} className="py-1">
                <div className="px-4 py-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  {pillar}
                </div>
                {items.map((cmd) => (
                  <button
                    key={cmd.section}
                    type="button"
                    onClick={() => {
                      onNavigate(cmd.section);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between px-4 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <div className="flex items-center gap-2.5">
                      <Compass className="h-3.5 w-3.5 text-slate-400" />
                      <span className="text-xs font-medium text-slate-800 dark:text-slate-200">{cmd.label}</span>
                    </div>
                    <span className="font-mono text-[10px] uppercase text-slate-500">{cmd.hint}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
