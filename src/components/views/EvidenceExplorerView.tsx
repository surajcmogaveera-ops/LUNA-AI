import { useEffect, useState } from 'react';
import { GitBranch, Layers } from 'lucide-react';
import type { EvidenceGraphEdge, EvidenceGraphNode, ProvenanceRecord } from '../../types/mission.ts';
import { TruthBadge } from '../common/TruthBadge.tsx';

export function EvidenceExplorerView() {
  const [nodes, setNodes] = useState<EvidenceGraphNode[]>([]);
  const [edges, setEdges] = useState<EvidenceGraphEdge[]>([]);
  const [provenance, setProvenance] = useState<ProvenanceRecord[]>([]);
  const [selectedNode, setSelectedNode] = useState<EvidenceGraphNode | null>(null);

  useEffect(() => {
    fetch('/api/v1/evidence')
      .then((r) => r.json())
      .then((d: { provenance: ProvenanceRecord[]; graph: { nodes: EvidenceGraphNode[]; edges: EvidenceGraphEdge[] } }) => {
        setProvenance(d.provenance ?? []);
        setNodes(d.graph?.nodes ?? []);
        setEdges(d.graph?.edges ?? []);
        setSelectedNode(d.graph?.nodes?.[0] ?? null);
      })
      .catch(() => {});
  }, []);

  const nodeColor = (type: EvidenceGraphNode['type']) => {
    switch (type) {
      case 'source':
        return '#0ea5e9';
      case 'solar':
        return '#f59e0b';
      case 'terrain':
        return '#00d5ff';
      case 'orbital':
        return '#8b7cff';
      case 'rover':
        return '#10b981';
      case 'ai':
        return '#ec4899';
      default:
        return '#64748b';
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
          <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            Evidence Explorer & Scientific Lineage Graph
          </h1>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Interactive trace of how raw datasets, hardware sensors, and Knowledge Base documents flow into LUNA AI explanations and mission reports.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* SVG Provenance Graph */}
        <div className="lg:col-span-2 rounded border border-slate-200 dark:border-slate-800 bg-[#050b16] p-4 overflow-x-auto">
          <svg viewBox="0 0 880 510" className="w-full min-w-[640px] h-[420px]">
            <defs>
              <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L0,6 L7,3 z" fill="#475569" />
              </marker>
            </defs>
            {edges.map((e) => {
              const s = nodes.find((n) => n.id === e.source);
              const t = nodes.find((n) => n.id === e.target);
              if (!s || !t) return null;
              const mx = (s.x + t.x) / 2;
              const my = (s.y + t.y) / 2;
              return (
                <g key={e.id}>
                  <line x1={s.x + 70} y1={s.y + 22} x2={t.x} y2={t.y + 22} stroke="#334155" strokeWidth="1.5" markerEnd="url(#arrow)" />
                  <text x={mx + 24} y={my + 16} fill="#64748b" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    {e.relation}
                  </text>
                </g>
              );
            })}
            {nodes.map((n) => {
              const isSelected = selectedNode?.id === n.id;
              return (
                <g key={n.id} onClick={() => setSelectedNode(n)} className="cursor-pointer">
                  <rect
                    x={n.x - 10}
                    y={n.y}
                    width="155"
                    height="46"
                    rx="4"
                    fill="#0a1424"
                    stroke={isSelected ? '#00d5ff' : nodeColor(n.type)}
                    strokeWidth={isSelected ? '2.5' : '1.2'}
                  />
                  <text x={n.x} y={n.y + 18} fill="#f1f5f9" fontSize="11" fontWeight="600">
                    {n.label.slice(0, 22)}
                  </text>
                  <text x={n.x} y={n.y + 34} fill={nodeColor(n.type)} fontSize="9" fontFamily="JetBrains Mono, monospace">
                    {n.type.toUpperCase()} · {n.dataMode}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Node Inspector */}
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-3">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Node Provenance Inspector</div>
          {selectedNode ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">{selectedNode.label}</h2>
                <TruthBadge mode={selectedNode.dataMode} compact />
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {Object.entries(selectedNode.metadata).map(([k, v]) => (
                  <div key={k} className="py-2 flex justify-between gap-3">
                    <span className="text-slate-500">{k}</span>
                    <span className="font-mono text-right text-slate-800 dark:text-slate-200">{v}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500">Click any node in the graph to inspect lineage metadata.</p>
          )}
        </div>
      </div>

      {/* Provenance Records Table */}
      <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div className="flex items-center gap-2 mb-3">
          <Layers className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Auditable Provenance Records
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 font-mono text-[10px] uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Target</th>
                <th className="py-2 pr-3">Truth Mode</th>
                <th className="py-2 pr-3">Source</th>
                <th className="py-2 pr-3">Rule / Model</th>
                <th className="py-2 pr-3">Missing Fields</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {provenance.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">{p.target}</td>
                  <td className="py-2.5 pr-3">
                    <TruthBadge mode={p.dataMode} compact />
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{p.sourceName}</td>
                  <td className="py-2.5 pr-3 font-mono text-[11px]">{p.modelOrRuleVersion}</td>
                  <td className="py-2.5 pr-3 text-amber-700 dark:text-amber-300">{p.missingFields.join(', ') || 'None'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
