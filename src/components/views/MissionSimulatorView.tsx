import { useState } from 'react';
import { CheckCircle2, Columns, PlayCircle } from 'lucide-react';
import type { MissionScenario } from '../../types/mission.ts';
import { TruthBadge } from '../common/TruthBadge.tsx';

interface MissionSimulatorViewProps {
  scenarios: MissionScenario[];
  activeScenarioId: string;
  onSelectScenario: (id: string) => void;
}

export function MissionSimulatorView({ scenarios, activeScenarioId, onSelectScenario }: MissionSimulatorViewProps) {
  const [compareMode, setCompareMode] = useState(false);
  const [scenarioBId, setScenarioBId] = useState(scenarios[1]?.id ?? scenarios[0]?.id ?? '');

  const active = scenarios.find((s) => s.id === activeScenarioId) ?? scenarios[0];
  const scenarioB = scenarios.find((s) => s.id === scenarioBId) ?? scenarios[1] ?? scenarios[0];

  const renderDetailCard = (sc: MissionScenario, heading: string) => (
    <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{heading}</span>
        <TruthBadge mode="SIMULATED" compact />
      </div>
      <div>
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">{sc.name}</h2>
        <div className="font-mono text-xs text-sky-700 dark:text-cyan-400">
          {sc.missionIdentifier} · {sc.workspaceStatus}
        </div>
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-300">{sc.description}</p>
      <div className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-3 text-xs space-y-1.5">
        <div>
          <strong>Status Reason:</strong> {sc.statusReason}
        </div>
        <div>
          <strong>Expected System Behavior:</strong> {sc.expectedBehavior}
        </div>
        <div>
          <strong>Observed Behavior:</strong> {sc.observedResults}
        </div>
      </div>
      <div>
        <div className="font-mono text-[10px] uppercase text-slate-500 mb-1">Input Evidence</div>
        <ul className="list-disc pl-4 text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
          {sc.inputEvidence.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>
      <div>
        <div className="font-mono text-[10px] uppercase text-slate-500 mb-1">Mission Review Questions</div>
        <ul className="list-disc pl-4 text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
          {sc.reviewQuestions.map((q, idx) => (
            <li key={idx}>{q}</li>
          ))}
        </ul>
      </div>
      <div className="text-[11px] text-amber-700 dark:text-amber-300">
        <strong>Limitations:</strong> {sc.limitations}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div>
          <div className="flex items-center gap-2">
            <PlayCircle className="h-4 w-4 text-violet-500" />
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Mission Scenario Simulator
            </h1>
            <TruthBadge mode="SIMULATED" compact />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Educational scenarios isolating missing data, illumination bias, historical conjunctions, and ESP32 communication loss.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCompareMode((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium ${
            compareMode
              ? 'border-sky-600 bg-sky-500/15 text-sky-700 dark:border-cyan-400 dark:text-cyan-300'
              : 'border-slate-300 dark:border-slate-700'
          }`}
        >
          <Columns className="h-3.5 w-3.5" />
          {compareMode ? 'Exit Side-by-Side Comparison' : 'Compare Scenarios Side-by-Side'}
        </button>
      </div>

      {/* Scenario Selector Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {scenarios.map((sc) => {
          const isActive = sc.id === activeScenarioId;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => onSelectScenario(sc.id)}
              className={`rounded border p-3 text-left transition-colors ${
                isActive
                  ? 'border-sky-600 bg-sky-50 dark:border-cyan-400 dark:bg-cyan-950/30'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] hover:border-slate-400'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] text-slate-500">{sc.missionIdentifier}</span>
                {isActive && <CheckCircle2 className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400" />}
              </div>
              <div className="mt-1 font-display text-xs font-semibold text-slate-900 dark:text-slate-100">{sc.name}</div>
              <div className="mt-1.5 font-mono text-[10px] uppercase text-amber-600 dark:text-amber-300">{sc.workspaceStatus}</div>
            </button>
          );
        })}
      </div>

      {compareMode ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono uppercase text-slate-500">Select Comparison Scenario B:</span>
            <select
              value={scenarioB.id}
              onChange={(e) => setScenarioBId(e.target.value)}
              className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0a1424] px-2.5 py-1.5 text-xs"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {renderDetailCard(active, 'Active Scenario A')}
            {renderDetailCard(scenarioB, 'Comparison Scenario B')}
          </div>
        </div>
      ) : (
        active && renderDetailCard(active, 'Active Simulation Scenario')
      )}
    </div>
  );
}
