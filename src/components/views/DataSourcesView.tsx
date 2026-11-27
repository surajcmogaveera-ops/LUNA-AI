import { Database, RefreshCw } from 'lucide-react';
import type { DataSourceHealth } from '../../types/mission.ts';
import { TruthBadge } from '../common/TruthBadge.tsx';

interface DataSourcesViewProps {
  sources: DataSourceHealth[];
  onRefreshSolar: () => void;
  refreshing: boolean;
}

export function DataSourcesView({ sources, onRefreshSolar, refreshing }: DataSourcesViewProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div>
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Data Sources & Quality Validation Registry
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Explicit schema, unit, timestamp, freshness, and licensing status for every integrated data feed.
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={onRefreshSolar}
          className="inline-flex items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Verify & Refresh Feeds
        </button>
      </div>

      <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 dark:border-slate-800 font-mono text-[10px] uppercase text-slate-500">
            <tr>
              <th className="p-3.5">Source / Provider</th>
              <th className="p-3.5">Module</th>
              <th className="p-3.5">Truth Mode</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Freshness</th>
              <th className="p-3.5">Validation (Schema/Unit/Time)</th>
              <th className="p-3.5">Missing / Disclosure</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {sources.map((src) => (
              <tr key={src.id} className="align-top">
                <td className="p-3.5">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">{src.name}</div>
                  <div className="text-[11px] text-slate-500">{src.provider}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-slate-400">{src.license}</div>
                </td>
                <td className="p-3.5 text-slate-700 dark:text-slate-300">{src.module}</td>
                <td className="p-3.5">
                  <TruthBadge mode={src.dataMode} compact />
                </td>
                <td className="p-3.5 font-mono font-semibold">
                  <span
                    className={
                      src.status === 'HEALTHY'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : src.status === 'DEGRADED'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }
                  >
                    {src.status}
                  </span>
                </td>
                <td className="p-3.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">{src.freshness}</td>
                <td className="p-3.5 font-mono text-[11px]">
                  {src.schemaValidation} / {src.unitValidation} / {src.timestampValidation}
                </td>
                <td className="p-3.5 text-slate-600 dark:text-slate-300 max-w-xs">
                  <div>{src.missingDataSummary}</div>
                  {src.errorDetails && <div className="mt-1 font-mono text-[10px] text-rose-500">{src.errorDetails}</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
