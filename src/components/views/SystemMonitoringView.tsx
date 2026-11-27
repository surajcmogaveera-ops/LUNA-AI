import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, ShieldCheck } from 'lucide-react';
import type { MissionAlert } from '../../types/mission.ts';

interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  module: string;
  detail: string;
  actor: string;
}

interface SystemMonitoringViewProps {
  alerts: MissionAlert[];
  onAcknowledgeAlert: (id: string) => void;
}

export function SystemMonitoringView({ alerts, onAcknowledgeAlert }: SystemMonitoringViewProps) {
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'CRITICAL' | 'WARNING' | 'INFO'>('ALL');
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    fetch('/api/v1/audit-logs')
      .then((r) => r.json())
      .then((d: { auditLogs: AuditLog[] }) => setAuditLogs(d.auditLogs ?? []))
      .catch(() => {});
  }, [alerts]);

  const filteredAlerts = alerts.filter((a) => severityFilter === 'ALL' || a.severity === severityFilter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div>
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-amber-500" />
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              System Monitoring, Alert Center & Audit Log
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Track sensor obstacles, permanent-shadow occlusions, communication safe-stops, and immutable operator actions.
          </p>
        </div>

        <div className="flex gap-1.5">
          {(['ALL', 'CRITICAL', 'WARNING', 'INFO'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`rounded-sm border px-2.5 py-1 font-mono text-[10px] uppercase ${
                severityFilter === sev
                  ? 'border-sky-600 bg-sky-500/15 text-sky-700 dark:border-cyan-400 dark:text-cyan-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>
      </div>

      {/* Alerts List */}
      <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] divide-y divide-slate-200 dark:divide-slate-800">
        {filteredAlerts.map((al) => (
          <div key={al.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span
                  className={`font-bold ${
                    al.severity === 'CRITICAL'
                      ? 'text-rose-500'
                      : al.severity === 'WARNING'
                      ? 'text-amber-500'
                      : 'text-sky-500'
                  }`}
                >
                  {al.severity}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-600 dark:text-slate-300">{al.sourceModule}</span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-500">{al.timestamp}</span>
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{al.title}</div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{al.description}</p>
              <p className="text-[11px] text-slate-500">
                <strong>Suggested Investigation:</strong> {al.suggestedInvestigation}
              </p>
            </div>

            <div className="shrink-0">
              {al.acknowledged ? (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Acknowledged
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onAcknowledgeAlert(al.id)}
                  className="rounded border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Acknowledge
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Audit Log */}
      <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Session Audit Trail ({auditLogs.length})
          </h2>
        </div>
        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {auditLogs.map((log) => (
            <div key={log.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono font-semibold text-sky-700 dark:text-cyan-400">{log.action}</span>{' '}
                <span className="text-slate-500">[{log.module}]</span>{' '}
                <span className="text-slate-700 dark:text-slate-300">{log.detail}</span>
              </div>
              <div className="font-mono text-[10px] text-slate-500">
                {log.actor} · {new Date(log.timestamp).toISOString().slice(11, 19)}Z
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
