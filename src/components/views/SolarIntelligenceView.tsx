import { useMemo, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Bot, Download, RefreshCw, ShieldAlert, Sun } from 'lucide-react';
import type { SolarModuleData } from '../../types/mission.ts';
import { TruthBadge } from '../common/TruthBadge.tsx';

interface SolarIntelligenceViewProps {
  solar: SolarModuleData;
  onRefresh: () => void;
  refreshing: boolean;
  onAskLunaSolar: (prompt: string) => void;
}

const TIME_WINDOWS = [
  { id: '1h', label: '1h', hours: 1 },
  { id: '6h', label: '6h', hours: 6 },
  { id: '12h', label: '12h', hours: 12 },
  { id: '24h', label: '24h', hours: 24 },
  { id: '3d', label: '3d', hours: 72 },
  { id: '7d', label: '7d', hours: 168 },
] as const;

export function SolarIntelligenceView({ solar, onRefresh, refreshing, onAskLunaSolar }: SolarIntelligenceViewProps) {
  const [windowId, setWindowId] = useState<(typeof TIME_WINDOWS)[number]['id']>('7d');

  const filteredObservations = useMemo(() => {
    const obs = solar.observations;
    if (obs.length === 0) return [];
    const cfg = TIME_WINDOWS.find((w) => w.id === windowId) ?? TIME_WINDOWS[5];
    const latestMs = Date.parse(obs[obs.length - 1].timestamp);
    const cutoff = latestMs - cfg.hours * 3600 * 1000;
    const sliced = obs.filter((o) => Date.parse(o.timestamp) >= cutoff);
    const list = sliced.length >= 2 ? sliced : obs;
    return list.map((o) => ({
      ...o,
      label: new Date(o.timestamp).toISOString().slice(5, 16).replace('T', ' '),
      longSafe: o.longFlux && o.longFlux > 0 ? o.longFlux : 1e-9,
      shortSafe: o.shortFlux && o.shortFlux > 0 ? o.shortFlux : 1e-9,
    }));
  }, [solar.observations, windowId]);

  const handleDownloadCsv = () => {
    const header = 'timestamp,satellite,longFlux_Wm2,shortFlux_Wm2,flareClass,qualityFlag\n';
    const rows = solar.observations
      .map((o) => `${o.timestamp},${o.satellite},${o.longFlux ?? ''},${o.shortFlux ?? ''},${o.flareClass},${o.qualityFlag}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noaa_goes_xray_${solar.dataMode.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Sun className="h-4 w-4 text-amber-500" />
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Solar Activity Intelligence (NOAA GOES X-Ray Flux)
            </h1>
            <TruthBadge mode={solar.dataMode} compact />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {solar.provider} · {solar.satelliteId} · Measurement Unit: {solar.measurementUnits}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Fetching NOAA...' : 'Refresh Feed'}
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() =>
              onAskLunaSolar(
                `Interpret the latest NOAA GOES X-ray flux (${solar.currentFlareClass}, ${
                  solar.latestLongFlux !== null ? solar.latestLongFlux.toExponential(2) : 'UNKNOWN'
                } W/m², mode=${solar.dataMode}) and explain what the 0.1-0.8 nm chart shows without claiming flare prediction.`
              )
            }
            className="inline-flex items-center gap-1.5 rounded border border-violet-500/50 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-700 dark:text-violet-300 hover:bg-violet-500/20"
          >
            <Bot className="h-3.5 w-3.5" />
            Explain Chart
          </button>
        </div>
      </div>

      {/* Explicit Fallback Notice when NOAA unreachable */}
      {solar.dataMode === 'HISTORICAL' && (
        <div className="rounded border border-amber-500/50 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <strong>Offline Archive Fallback Active (HISTORICAL):</strong> {solar.qualityReport.warnings[0]}
          </div>
        </div>
      )}

      {/* NOAA R1-R5 Radio Blackout Reference Scale */}
      <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3.5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
            NOAA R-Scale X-Ray Radio Blackout Threshold Reference
          </span>
          <span className="font-mono text-[10px] text-slate-500">
            Window Peak:{' '}
            <strong className="text-slate-900 dark:text-slate-100">
              {filteredObservations.length > 0
                ? `${Math.max(...filteredObservations.map((o) => o.longSafe)).toExponential(2)} W/m²`
                : 'UNKNOWN'}
            </strong>
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-[11px] font-mono">
          {[
            { code: 'Quiet', range: '< 1e-5', active: (solar.latestLongFlux ?? 0) < 1e-5 },
            { code: 'R1 Minor', range: 'M1 (1e-5)', active: (solar.latestLongFlux ?? 0) >= 1e-5 && (solar.latestLongFlux ?? 0) < 5e-5 },
            { code: 'R2 Moderate', range: 'M5 (5e-5)', active: (solar.latestLongFlux ?? 0) >= 5e-5 && (solar.latestLongFlux ?? 0) < 1e-4 },
            { code: 'R3 Strong', range: 'X1 (1e-4)', active: (solar.latestLongFlux ?? 0) >= 1e-4 && (solar.latestLongFlux ?? 0) < 1e-3 },
            { code: 'R4 Severe', range: 'X10 (1e-3)', active: (solar.latestLongFlux ?? 0) >= 1e-3 && (solar.latestLongFlux ?? 0) < 2e-3 },
            { code: 'R5 Extreme', range: 'X20 (2e-3)', active: (solar.latestLongFlux ?? 0) >= 2e-3 },
          ].map((lvl) => (
            <div
              key={lvl.code}
              className={`rounded-sm border px-2.5 py-1.5 ${
                lvl.active
                  ? 'border-sky-500 bg-sky-500/10 text-sky-700 dark:border-cyan-400 dark:text-cyan-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500'
              }`}
            >
              <div>{lvl.code}</div>
              <div className="text-[10px] opacity-80">{lvl.range}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Telemetry Summary Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3">
          <div className="text-[11px] text-slate-500">Current Flare Class</div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-slate-100">{solar.currentFlareClass}</div>
        </div>
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3">
          <div className="text-[11px] text-slate-500">Long Channel (0.1–0.8 nm)</div>
          <div className="mt-1 font-mono text-base font-semibold text-sky-700 dark:text-cyan-400 tabular-nums">
            {solar.latestLongFlux !== null ? `${solar.latestLongFlux.toExponential(2)}` : 'UNKNOWN'}
          </div>
        </div>
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3">
          <div className="text-[11px] text-slate-500">Short Channel (0.05–0.4 nm)</div>
          <div className="mt-1 font-mono text-base font-semibold text-violet-700 dark:text-violet-400 tabular-nums">
            {solar.latestShortFlux !== null ? `${solar.latestShortFlux.toExponential(2)}` : 'UNKNOWN'}
          </div>
        </div>
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3">
          <div className="text-[11px] text-slate-500">Observation Timestamp</div>
          <div className="mt-1 font-mono text-xs font-medium text-slate-800 dark:text-slate-200">
            {solar.latestObservationTimestamp ? new Date(solar.latestObservationTimestamp).toISOString().slice(0, 19) + 'Z' : 'UNKNOWN'}
          </div>
        </div>
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3">
          <div className="text-[11px] text-slate-500">Data Quality Validation</div>
          <div className="mt-1 font-mono text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {solar.qualityReport.validRecords} valid · {solar.qualityReport.missingRecords} skipped
          </div>
        </div>
      </div>

      {/* Main Logarithmic Flux Chart */}
      <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              GOES Primary X-Ray Irradiance (Log Scale, W/m²)
            </h2>
            <p className="text-[11px] text-slate-500">
              Class thresholds: B (10⁻⁷), C (10⁻⁶), M (10⁻⁵), X (10⁻⁴ W/m²). Descriptive telemetry only—not flare forecasting.
            </p>
          </div>
          <div className="flex gap-1">
            {TIME_WINDOWS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setWindowId(w.id)}
                className={`rounded-sm border px-2 py-1 font-mono text-[11px] ${
                  windowId === w.id
                    ? 'border-sky-600 bg-sky-500/15 text-sky-700 dark:border-cyan-400 dark:text-cyan-300'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={filteredObservations} margin={{ top: 10, right: 20, bottom: 10, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8' }} minTickGap={32} />
              <YAxis
                scale="log"
                domain={[1e-9, 1e-3]}
                allowDataOverflow
                tickFormatter={(v) => Number(v).toExponential(0)}
                tick={{ fontSize: 10, fill: '#94a3b8' }}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#050b16', borderColor: '#1c2d47', fontSize: '11px', color: '#f1f5f9' }}
                formatter={(val: unknown) => (typeof val === 'number' ? `${val.toExponential(3)} W/m²` : String(val))}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <ReferenceLine y={1e-4} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'X-Class', fill: '#ef4444', fontSize: 10 }} />
              <ReferenceLine y={1e-5} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'M-Class', fill: '#f59e0b', fontSize: 10 }} />
              <ReferenceLine y={1e-6} stroke="#38bdf8" strokeDasharray="4 4" label={{ value: 'C-Class', fill: '#38bdf8', fontSize: 10 }} />
              <Line type="monotone" dataKey="longSafe" name="0.1–0.8 nm (Long)" stroke="#00d5ff" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="shortSafe" name="0.05–0.4 nm (Short)" stroke="#8b7cff" dot={false} strokeWidth={1.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Historical Peaks + Separate Experimental PRELIMINARY Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Historical Solar Flare Benchmarks
            </h3>
            <TruthBadge mode="HISTORICAL" compact />
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {solar.historicalPeaks.map((pk) => (
              <div key={pk.id} className="py-2.5 text-xs">
                <div className="flex items-center justify-between font-mono">
                  <span className="font-bold text-amber-600 dark:text-amber-300">{pk.flareClass}</span>
                  <span className="text-slate-500">{pk.date}</span>
                </div>
                <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                  {pk.region} · {pk.peakFluxWm2.toExponential(1)} W/m²
                </div>
                <div className="mt-0.5 text-slate-500 dark:text-slate-400">{pk.notes}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Strictly Separate Preliminary Experimental Panel */}
        <div className="rounded border border-rose-500/35 bg-rose-500/5 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Experimental Research Note: Short-to-Long Spectral Ratio
              </h3>
              <TruthBadge mode="PRELIMINARY" compact />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              This experimental panel computes only the instantaneous spectral hardness ratio (0.05–0.4 nm divided by 0.1–0.8 nm). It is isolated from operational telemetry and is NOT an operational flare forecast.
            </p>
            <div className="mt-4 rounded border border-rose-500/25 bg-white/70 dark:bg-[#050b16] p-3 font-mono text-xs space-y-1.5">
              <div>
                <span className="text-slate-500">Spectral Ratio (Short / Long):</span>{' '}
                <strong>
                  {solar.latestLongFlux && solar.latestShortFlux
                    ? (solar.latestShortFlux / solar.latestLongFlux).toFixed(3)
                    : 'UNKNOWN'}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Validation Status:</span> Unvalidated experimental research metric
              </div>
            </div>
          </div>
          <p className="mt-4 text-[11px] text-slate-500 dark:text-slate-400">
            <strong>Limitation:</strong> {solar.limitations}
          </p>
        </div>
      </div>
    </div>
  );
}
