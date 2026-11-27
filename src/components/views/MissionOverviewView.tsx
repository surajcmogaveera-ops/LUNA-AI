import { Activity, AlertTriangle, ArrowRight, Bot, Cpu, FileText, Mountain, Orbit, RefreshCw, Sun } from 'lucide-react';
import type {
  ActivityEvent,
  DataSourceHealth,
  MissionAlert,
  MissionScenario,
  NavSection,
  OrbitalConjunctionEvent,
  RoverStatus,
  SolarModuleData,
  TerrainPlate,
} from '../../types/mission.ts';
import { TruthBadge } from '../common/TruthBadge.tsx';

interface MissionOverviewViewProps {
  activeMissionId: string;
  activeScenario: MissionScenario;
  scenarios: MissionScenario[];
  terrainPlates: TerrainPlate[];
  solar: SolarModuleData;
  orbitalEvents: OrbitalConjunctionEvent[];
  rover: RoverStatus;
  alerts: MissionAlert[];
  activities: ActivityEvent[];
  dataSources: DataSourceHealth[];
  onSelectScenario: (id: string) => void;
  onNavigate: (section: NavSection) => void;
  onRefreshSolar: () => void;
  onGenerateReport: () => void;
  onAskLunaPrompt: (prompt: string) => void;
}

export function MissionOverviewView({
  activeMissionId,
  activeScenario,
  scenarios,
  terrainPlates,
  solar,
  orbitalEvents,
  rover,
  alerts,
  activities,
  dataSources,
  onSelectScenario,
  onNavigate,
  onRefreshSolar,
  onGenerateReport,
  onAskLunaPrompt,
}: MissionOverviewViewProps) {
  const primaryPlate = terrainPlates[0];
  const reviewCount = primaryPlate
    ? primaryPlate.cells.filter((c) => c.reviewStatus === 'REVIEW REQUIRED' || c.reviewStatus === 'OBSTACLE ANNOTATED').length
    : 0;
  const unknownCount = primaryPlate
    ? primaryPlate.cells.filter((c) => c.reviewStatus === 'UNKNOWN' || c.reviewStatus === 'UNCLASSIFIED').length
    : 0;
  const latestOrbital = orbitalEvents[0];
  const unackAlerts = alerts.filter((a) => !a.acknowledged);

  return (
    <div className="space-y-6">
      {/* Mission Header & Scenario Selector */}
      <section className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-sky-700 dark:text-cyan-400">
              <span>LUNAR RISK DESK</span>
              <span className="text-slate-400">·</span>
              <span>MISSION {activeMissionId}</span>
              <span className="text-slate-400">·</span>
              <span>INDEPENDENT DOMAIN INTELLIGENCE</span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {activeScenario.name}
            </h1>
            <p className="max-w-3xl text-sm text-slate-600 dark:text-slate-300">{activeScenario.description}</p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <label className="flex flex-col gap-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Active Mission Scenario</span>
              <select
                value={activeScenario.id}
                onChange={(e) => onSelectScenario(e.target.value)}
                className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.missionIdentifier})
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Workspace Status Disclosure (No combined risk percentage) */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
          <div className="md:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">Workspace Status:</span>
              <span className="rounded-sm border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                {activeScenario.workspaceStatus}
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                · Unacknowledged Alerts: <strong className="text-slate-900 dark:text-slate-100">{unackAlerts.length}</strong>
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{activeScenario.statusReason}</p>
          </div>

          <div className="flex flex-wrap items-center justify-start md:justify-end gap-2">
            <button
              type="button"
              onClick={onRefreshSolar}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sync NOAA
            </button>
            <button
              type="button"
              onClick={onGenerateReport}
              className="inline-flex items-center gap-1.5 rounded border border-sky-600 bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700 dark:border-cyan-500 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
            >
              <FileText className="h-3.5 w-3.5" />
              Generate Brief
            </button>
            <button
              type="button"
              onClick={() => {
                onAskLunaPrompt('Summarize the current independent evidence across Terrain, Solar, Orbital, and Rover modules including all missing fields.');
                onNavigate('luna-ai');
              }}
              className="inline-flex items-center gap-1.5 rounded border border-violet-500/50 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-700 dark:text-violet-300 hover:bg-violet-500/20"
            >
              <Bot className="h-3.5 w-3.5" />
              Ask LUNA AI
            </button>
          </div>
        </div>
      </section>

      {/* Three Strictly Independent Scientific Evidence Domains */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Independent Scientific Evidence Domains
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Terrain, Solar, and Orbital indices remain strictly separated—never merged into a single composite risk score.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* SW-1 Terrain */}
          <div className="flex flex-col justify-between rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Mountain className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    SW-1 · Lunar Terrain
                  </span>
                </div>
                <TruthBadge mode={primaryPlate?.dataMode ?? 'SAMPLE'} compact />
              </div>

              <div className="mt-3 text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                {primaryPlate?.name ?? 'No Terrain Plate'}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-500">{primaryPlate?.region}</div>

              <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200 dark:border-slate-800 pt-3 text-xs">
                <div>
                  <dt className="text-slate-500">Cells Flagged</dt>
                  <dd className="font-mono text-sm font-semibold text-amber-600 dark:text-amber-300 tabular-nums">
                    {reviewCount} / {primaryPlate?.cells.length ?? 0}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Shadow Occluded</dt>
                  <dd className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                    {unknownCount} UNKNOWN
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Solar Incidence</dt>
                  <dd className="font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                    {primaryPlate?.solarIncidenceDeg !== null && primaryPlate?.solarIncidenceDeg !== undefined
                      ? `${primaryPlate.solarIncidenceDeg}°`
                      : 'UNKNOWN'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Rule Version</dt>
                  <dd className="font-mono text-xs text-slate-700 dark:text-slate-300">
                    {primaryPlate?.cells[0]?.ruleVersion ?? 'N/A'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 truncate max-w-[190px]">{primaryPlate?.sourceIdentifier}</span>
              <button
                type="button"
                onClick={() => onNavigate('terrain')}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-cyan-400 hover:underline"
              >
                Inspect Terrain <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* SW-2 Solar */}
          <div className="flex flex-col justify-between rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sun className="h-4 w-4 text-amber-500" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    SW-2 · Solar Activity
                  </span>
                </div>
                <TruthBadge mode={solar.dataMode} compact />
              </div>

              <div className="mt-3 flex items-baseline gap-2.5">
                <span className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {solar.currentFlareClass}
                </span>
                <span className="font-mono text-xs text-slate-500">GOES 0.1–0.8 nm Class</span>
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-500">{solar.satelliteId}</div>

              <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200 dark:border-slate-800 pt-3 text-xs">
                <div>
                  <dt className="text-slate-500">Latest Long Flux</dt>
                  <dd className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {solar.latestLongFlux !== null ? `${solar.latestLongFlux.toExponential(2)} W/m²` : 'UNKNOWN'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Freshness</dt>
                  <dd className="font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                    {solar.freshnessMinutes !== null ? `${solar.freshnessMinutes} min ago` : 'Historical Archive'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Source Health</dt>
                  <dd className="font-mono text-xs text-slate-700 dark:text-slate-300">{solar.sourceStatus}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Validated Points</dt>
                  <dd className="font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                    {solar.qualityReport.validRecords}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 truncate max-w-[190px]">{solar.provider}</span>
              <button
                type="button"
                onClick={() => onNavigate('solar')}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-cyan-400 hover:underline"
              >
                Inspect Solar <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* SW-5 Orbital */}
          <div className="flex flex-col justify-between rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Orbit className="h-4 w-4 text-violet-500" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    SW-5 · Orbital Events
                  </span>
                </div>
                <TruthBadge mode={latestOrbital?.dataMode ?? 'HISTORICAL'} compact />
              </div>

              <div className="mt-3 text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                {latestOrbital?.eventIdentifier ?? 'No Event'}
              </div>
              <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 truncate">
                {latestOrbital?.primaryObject} ↔ {latestOrbital?.secondaryObject}
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200 dark:border-slate-800 pt-3 text-xs">
                <div>
                  <dt className="text-slate-500">Miss Distance</dt>
                  <dd className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {latestOrbital?.missDistanceMeters !== null && latestOrbital?.missDistanceMeters !== undefined
                      ? `${latestOrbital.missDistanceMeters.toLocaleString()} m`
                      : 'UNKNOWN'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Rel. Velocity</dt>
                  <dd className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {latestOrbital?.relativeVelocityKmS !== null && latestOrbital?.relativeVelocityKmS !== undefined
                      ? `${latestOrbital.relativeVelocityKmS} km/s`
                      : 'UNKNOWN'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Regime</dt>
                  <dd className="font-mono text-xs text-slate-700 dark:text-slate-300">{latestOrbital?.orbitalRegime}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Archive Count</dt>
                  <dd className="font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                    {orbitalEvents.length} records
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">Covariance: Unavailable</span>
              <button
                type="button"
                onClick={() => onNavigate('orbital')}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-cyan-400 hover:underline"
              >
                Inspect Orbital <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Hardware Demonstrator + Data Freshness + Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Rover Hardware Card */}
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-emerald-500" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Tabletop Rover Hardware
                </span>
              </div>
              <TruthBadge mode={rover.dataMode} compact />
            </div>

            <div className="mt-3 flex items-baseline justify-between">
              <div>
                <div className="text-xs text-slate-500">Movement State</div>
                <div className="font-mono text-lg font-bold text-slate-900 dark:text-slate-100">{rover.movementState}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500">HC-SR04 Ultrasonic</div>
                <div className="font-mono text-lg font-bold text-sky-700 dark:text-cyan-400 tabular-nums">
                  {rover.latestDistanceCm !== null ? `${rover.latestDistanceCm} cm` : 'UNKNOWN'}
                </div>
              </div>
            </div>

            <div className="mt-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-2.5 text-xs">
              <div className="font-mono text-[11px] text-slate-500">
                Bridge: {rover.connectionMode} · Threshold: &lt;{rover.obstacleThresholdCm} cm
              </div>
              <div className="mt-1 text-slate-700 dark:text-slate-300">{rover.lastEvent}</div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
            <span className="font-mono text-[11px] text-slate-500">{rover.firmwareVersion}</span>
            <button
              type="button"
              onClick={() => onNavigate('rover')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-cyan-400 hover:underline"
            >
              Rover Console <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Data Source Health Summary */}
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Data Freshness & Sources
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('data-sources')}
              className="text-xs text-sky-700 dark:text-cyan-400 hover:underline"
            >
              Details
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {dataSources.slice(0, 5).map((src) => (
              <div key={src.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="truncate font-medium text-slate-800 dark:text-slate-200">{src.name}</div>
                  <div className="font-mono text-[10px] text-slate-500">{src.freshness}</div>
                </div>
                <span
                  className={`shrink-0 font-mono text-[10px] uppercase font-semibold ${
                    src.status === 'HEALTHY'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : src.status === 'DEGRADED'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {src.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity & Alerts */}
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Recent Mission Timeline
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('monitoring')}
              className="text-xs text-sky-700 dark:text-cyan-400 hover:underline"
            >
              Alerts ({unackAlerts.length})
            </button>
          </div>

          <div className="space-y-2.5 max-h-[210px] overflow-y-auto pr-1">
            {activities.slice(0, 7).map((act) => (
              <div key={act.id} className="border-b border-slate-100 dark:border-slate-800/70 pb-2 last:border-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase text-sky-700 dark:text-cyan-400">{act.module}</span>
                  <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                    {new Date(act.timestamp).toISOString().slice(11, 19)} UTC
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">{act.summary}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
