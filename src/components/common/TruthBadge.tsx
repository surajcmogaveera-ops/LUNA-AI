import { Activity, Archive, Beaker, Cpu, Radio } from 'lucide-react';
import type { TruthLabel } from '../../types/mission.ts';

interface TruthBadgeProps {
  mode: TruthLabel;
  compact?: boolean;
}

const TRUTH_STYLE_MAP: Record<
  TruthLabel,
  { border: string; text: string; bg: string; label: string; glyph: typeof Radio }
> = {
  LIVE: {
    border: 'border-emerald-500/40',
    text: 'text-emerald-700 dark:text-emerald-300',
    bg: 'bg-emerald-500/10',
    label: 'LIVE',
    glyph: Radio,
  },
  SAMPLE: {
    border: 'border-sky-500/40',
    text: 'text-sky-700 dark:text-sky-300',
    bg: 'bg-sky-500/10',
    label: 'SAMPLE',
    glyph: Activity,
  },
  HISTORICAL: {
    border: 'border-amber-500/40',
    text: 'text-amber-700 dark:text-amber-300',
    bg: 'bg-amber-500/10',
    label: 'HISTORICAL',
    glyph: Archive,
  },
  SIMULATED: {
    border: 'border-violet-500/40',
    text: 'text-violet-700 dark:text-violet-300',
    bg: 'bg-violet-500/10',
    label: 'SIMULATED',
    glyph: Cpu,
  },
  PRELIMINARY: {
    border: 'border-rose-500/40',
    text: 'text-rose-700 dark:text-rose-300',
    bg: 'bg-rose-500/10',
    label: 'PRELIMINARY',
    glyph: Beaker,
  },
};

export function TruthBadge({ mode, compact = false }: TruthBadgeProps) {
  const cfg = TRUTH_STYLE_MAP[mode] ?? TRUTH_STYLE_MAP.SAMPLE;
  const Icon = cfg.glyph;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-sm border font-mono uppercase tracking-[0.12em] ${cfg.border} ${cfg.bg} ${cfg.text} ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      }`}
      title={`Scientific Truth Mode: ${cfg.label}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{cfg.label}</span>
    </span>
  );
}
