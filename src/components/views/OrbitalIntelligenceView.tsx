import { useState } from 'react';
import { Bot, Download, Orbit, Search } from 'lucide-react';
import type { OrbitalConjunctionEvent } from '../../types/mission.ts';
import { TruthBadge } from '../common/TruthBadge.tsx';
import { ErrorBoundary } from '../common/ErrorBoundary.tsx';
import { Lunar3DViewport } from '../three/Lunar3DViewport.tsx';

interface OrbitalIntelligenceViewProps {
  events: OrbitalConjunctionEvent[];
  onAskLunaOrbital: (prompt: string) => void;
}

export function OrbitalIntelligenceView({ events, onAskLunaOrbital }: OrbitalIntelligenceViewProps) {
  const [query, setQuery] = useState('');
  const [regimeFilter, setRegimeFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string>(events[0]?.id ?? '');
  const [screeningThresholdKm, setScreeningThresholdKm] = useState(5);

  const filtered = events.filter((ev) => {
    const matchesRegime = regimeFilter === 'ALL' || ev.orbitalRegime === regimeFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      ev.eventIdentifier.toLowerCase().includes(q) ||
      ev.primaryObject.toLowerCase().includes(q) ||
      ev.secondaryObject.toLowerCase().includes(q);
    return matchesRegime && matchesQuery;
  });

  const active = filtered.find((e) => e.id === selectedId) ?? filtered[0] ?? events[0];

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(active, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${active.eventIdentifier}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!active) return null;

  const muKm3S2 = active?.orbitalRegime === 'LEO' || active?.orbitalRegime === 'GEO' ? 398600.44 : 4902.8;
  const keplerPeriodMinutes =
    active?.orbitalElements?.semiMajorAxisKm
      ? Number(
          ((2 * Math.PI * Math.sqrt(Math.pow(active.orbitalElements.semiMajorAxisKm, 3) / muKm3S2)) / 60).toFixed(1)
        )
      : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div>
          <div className="flex items-center gap-2">
            <Orbit className="h-4 w-4 text-violet-500" />
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Orbital Event & Conjunction Intelligence
            </h1>
            <TruthBadge mode={active.dataMode} compact />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Historical conjunction case archive, Keplerian orbital period metrics, and screening threshold explorer. Unavailable covariance fields are explicitly disclosed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export Record JSON
          </button>
          <button
            type="button"
            onClick={() =>
              onAskLunaOrbital(
                `Explain historical conjunction record ${active.eventIdentifier} (${active.primaryObject} and ${active.secondaryObject}) including its unavailable fields and why conjunction records do not automatically imply collision.`
              )
            }
            className="inline-flex items-center gap-1.5 rounded border border-violet-500/50 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-700 dark:text-violet-300 hover:bg-violet-500/20"
          >
            <Bot className="h-3.5 w-3.5" />
            Ask LUNA AI
          </button>
        </div>
      </div>

      {/* Screening Threshold Explorer & Keplerian Period Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3.5 text-xs">
        <div className="md:col-span-2 flex flex-col justify-center gap-1">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="text-slate-500">Educational Screening Threshold Explorer:</span>
            <span className="font-semibold text-sky-700 dark:text-cyan-400">{screeningThresholdKm} km ({(screeningThresholdKm * 1000).toLocaleString()} m)</span>
          </div>
          <input
            type="range"
            min={1}
            max={25}
            step={1}
            value={screeningThresholdKm}
            onChange={(e) => setScreeningThresholdKm(Number(e.target.value))}
            className="w-full"
          />
          <div className="text-[11px] text-slate-500">
            Selected Record Status:{' '}
            {active.missDistanceMeters === null ? (
              <strong className="text-slate-400">UNKNOWN (Missing miss distance)</strong>
            ) : active.missDistanceMeters <= screeningThresholdKm * 1000 ? (
              <strong className="text-amber-600 dark:text-amber-300">WITHIN SCREENING BOX (&le; {screeningThresholdKm} km)</strong>
            ) : (
              <strong className="text-emerald-600 dark:text-emerald-400">OUTSIDE SCREENING BOX (&gt; {screeningThresholdKm} km)</strong>
            )}
          </div>
        </div>
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-2.5 flex flex-col justify-center">
          <div className="text-[10px] font-mono uppercase text-slate-500">Keplerian Orbital Period (Primary)</div>
          <div className="mt-0.5 font-mono text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {keplerPeriodMinutes !== null ? `${keplerPeriodMinutes} min` : 'UNKNOWN'}
          </div>
          <div className="font-mono text-[10px] text-slate-500">
            a = {active.orbitalElements?.semiMajorAxisKm?.toLocaleString() ?? 'N/A'} km
          </div>
        </div>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search object, NORAD ID, or CDM identifier..."
            className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0a1424] pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'LUNAR_ORBIT', 'CISLUNAR', 'LEO'].map((reg) => (
            <button
              key={reg}
              type="button"
              onClick={() => setRegimeFilter(reg)}
              className={`rounded-sm border px-2.5 py-1 font-mono text-[10px] uppercase ${
                regimeFilter === reg
                  ? 'border-sky-600 bg-sky-500/15 text-sky-700 dark:border-cyan-400 dark:text-cyan-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              {reg.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Archive list */}
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] divide-y divide-slate-200 dark:divide-slate-800">
          {filtered.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => setSelectedId(ev.id)}
              className={`w-full p-3.5 text-left transition-colors ${
                ev.id === active.id ? 'bg-sky-50 dark:bg-cyan-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-sky-700 dark:text-cyan-400">{ev.eventIdentifier}</span>
                <TruthBadge mode={ev.dataMode} compact />
              </div>
              <div className="mt-1.5 text-xs font-medium text-slate-900 dark:text-slate-100">{ev.primaryObject}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">vs {ev.secondaryObject}</div>
              <div className="mt-1.5 font-mono text-[10px] text-slate-500">
                {ev.eventDate} · {ev.orbitalRegime} · Miss:{' '}
                {ev.missDistanceMeters !== null ? `${ev.missDistanceMeters.toLocaleString()} m` : 'UNKNOWN'}
              </div>
            </button>
          ))}
        </div>

        {/* Event Detail + 3D Orbital Shell */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="font-mono text-xs text-slate-500">{active.datasetSource}</div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {active.classification}
                </h2>
              </div>
              <span className="font-mono text-[11px] uppercase text-amber-700 dark:text-amber-300 border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 rounded-sm">
                {active.reviewStatus}
              </span>
            </div>

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-slate-200 dark:border-slate-800 py-3 text-xs">
              <div>
                <dt className="text-slate-500">Closest Approach (TCA)</dt>
                <dd className="font-mono font-medium mt-0.5">{active.closestApproachTimestamp}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Miss Distance</dt>
                <dd className="font-mono font-semibold mt-0.5 tabular-nums">
                  {active.missDistanceMeters !== null ? `${active.missDistanceMeters.toLocaleString()} m` : 'UNKNOWN'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Relative Velocity</dt>
                <dd className="font-mono font-semibold mt-0.5 tabular-nums">
                  {active.relativeVelocityKmS !== null ? `${active.relativeVelocityKmS} km/s` : 'UNKNOWN'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Inclination / Alt</dt>
                <dd className="font-mono font-medium mt-0.5 tabular-nums">
                  {active.orbitalElements
                    ? `${active.orbitalElements.inclinationDeg}° · ${active.orbitalElements.altitudeKm} km`
                    : 'UNKNOWN'}
                </dd>
              </div>
            </dl>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1.5">Event Timeline</div>
                <div className="space-y-2 border-l border-slate-200 dark:border-slate-700 pl-3">
                  {active.timeline.map((t, i) => (
                    <div key={i}>
                      <div className="font-mono text-[10px] text-sky-700 dark:text-cyan-400">
                        {t.timestamp} · {t.stage}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300">{t.detail}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Interpretation & Context</div>
                  <p className="text-slate-600 dark:text-slate-300">{active.interpretation}</p>
                </div>
                <div className="rounded border border-amber-500/35 bg-amber-500/10 p-2.5">
                  <div className="font-mono text-[10px] uppercase text-amber-700 dark:text-amber-300 mb-1">
                    Explicitly Unavailable Fields
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700 dark:text-slate-200">
                    {active.unavailableFields.map((uf, i) => (
                      <li key={i}>{uf}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <ErrorBoundary fallbackTitle="3D Orbital Visualizer Fault">
            <Lunar3DViewport
              mode="lunar-globe"
              selectedOrbitalName={active.eventIdentifier}
              heightClass="h-[340px]"
            />
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}
