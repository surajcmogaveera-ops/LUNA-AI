import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  Cpu,
  FileText,
  GitBranch,
  Globe2,
  Mountain,
  Orbit,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Sun,
} from 'lucide-react';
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
  const [feedTab, setFeedTab] = useState<'timeline' | 'alerts'>('timeline');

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
      {/* Band 1: Mission Control Hero & Scenario Bar */}
      <section className="overflow-hidden rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#081222]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-sky-700 dark:text-cyan-400">
                <span>Lunar AI</span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span>Mission Control Workspace</span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span>{activeMissionId}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {activeScenario.name}
              </h1>
              <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeScenario.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('terrain')}
                className="inline-flex items-center gap-1.5 rounded bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 whitespace-nowrap"
              >
                <Mountain className="h-3.5 w-3.5" />
                Explore Terrain &amp; 3D
              </button>
              <button
                type="button"
                onClick={() => {
                  onAskLunaPrompt('Summarize the current independent evidence across Lunar Terrain, Solar Activity, Orbital Conjunctions, and Rover Operations including all missing fields.');
                  onNavigate('luna-ai');
                }}
                className="inline-flex items-center gap-1.5 rounded border border-violet-500/50 bg-violet-500/10 px-3.5 py-2 text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-500/20 whitespace-nowrap"
              >
                <Bot className="h-3.5 w-3.5" />
                Open LUNA AI
              </button>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="inline-flex items-center gap-1.5 rounded border border-sky-500/50 bg-sky-500/10 px-3.5 py-2 text-xs font-semibold text-sky-700 dark:text-cyan-300 hover:bg-sky-500/20 whitespace-nowrap"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Mission Analytics
              </button>
              <button
                type="button"
                onClick={onGenerateReport}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <FileText className="h-3.5 w-3.5" />
                Generate Brief
              </button>
              <button
                type="button"
                onClick={onRefreshSolar}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Sync NOAA
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 relative min-h-[220px] border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-slate-950">
            <img
              src={primaryPlate?.imageUrl || '/src/assets/images/lunar_shackleton_rim_1795814300191.jpg'}
              alt={primaryPlate?.name || 'Lunar South Pole Survey'}
              className="h-full w-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050b16] via-[#050b16]/45 to-transparent" />
            <div className="absolute bottom-3.5 left-4 right-4 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">
                  Active Target Sector
                </span>
                <TruthBadge mode={primaryPlate?.dataMode ?? 'SAMPLE'} compact />
              </div>
              <div className="text-sm font-semibold text-white truncate">{primaryPlate?.name}</div>
              <div className="font-mono text-[11px] text-slate-300">{primaryPlate?.region}</div>
            </div>
          </div>
        </div>

        {/* Scenario Switcher & Workspace Status Bar */}
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] px-6 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Workspace Status:</span>
            <span className="rounded-sm border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              {activeScenario.workspaceStatus}
            </span>
            <span className="text-slate-600 dark:text-slate-300">{activeScenario.statusReason}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="overview-scenario-select" className="font-mono text-[10px] uppercase text-slate-500">
              Scenario:
            </label>
            <select
              id="overview-scenario-select"
              value={activeScenario.id}
              onChange={(e) => onSelectScenario(e.target.value)}
              className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0a1424] px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.missionIdentifier})
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Band 2: 01. Three Strictly Independent Scientific Evidence Domains */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              01. Independent Scientific Evidence Domains
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lunar Terrain, Solar Activity, and Orbital Events remain strictly separated—never merged into a single synthetic risk score.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <TruthBadge mode="LIVE" compact />
            <TruthBadge mode="SAMPLE" compact />
            <TruthBadge mode="HISTORICAL" compact />
            <TruthBadge mode="SIMULATED" compact />
            <TruthBadge mode="PRELIMINARY" compact />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Lunar Terrain */}
          <div className="flex flex-col justify-between rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Mountain className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    Lunar Terrain
                  </span>
                </div>
                <TruthBadge mode={primaryPlate?.dataMode ?? 'SAMPLE'} compact />
              </div>

              <div className="mt-3 text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                {primaryPlate?.name ?? 'No Terrain Plate'}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-500">{primaryPlate?.region}</div>

              <dl className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-200 dark:border-slate-800 pt-3 text-xs">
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
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-cyan-400 hover:underline whitespace-nowrap"
              >
                Inspect Terrain <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Solar Activity */}
          <div className="flex flex-col justify-between rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sun className="h-4 w-4 text-amber-500" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    Solar Activity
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

              <dl className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-200 dark:border-slate-800 pt-3 text-xs">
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
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-cyan-400 hover:underline whitespace-nowrap"
              >
                Inspect Solar <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Orbital Events */}
          <div className="flex flex-col justify-between rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Orbit className="h-4 w-4 text-violet-500" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    Orbital Events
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

              <dl className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-200 dark:border-slate-800 pt-3 text-xs">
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
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-cyan-400 hover:underline whitespace-nowrap"
              >
                Inspect Orbital <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Band 3: 02. Robotics & Workspace Suite Directory */}
      <section className="space-y-3">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            02. Hardware Demonstrator &amp; Workspace Suites
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Direct access to tabletop rover telemetry, analytics forecasting, simulation, RAG knowledge base, and reporting tools.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left: Tabletop Rover Hardware */}
          <div className="lg:col-span-5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 flex flex-col justify-between">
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
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-cyan-400 hover:underline whitespace-nowrap"
              >
                Rover Console <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Right: Organized 6-Tile Workspace Suite Directory */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              {
                title: '3D Digital Twins & Map',
                desc: 'Three.js crater relief, shadow traverse & DSN analog map',
                icon: Globe2,
                section: 'terrain' as NavSection,
              },
              {
                title: 'Mission Analytics',
                desc: 'Progress, propellant budgets & +24h linear projection',
                icon: BarChart3,
                section: 'analytics' as NavSection,
              },
              {
                title: 'Evidence Lineage',
                desc: 'Trace raw telemetry feeds & RAG passages to reports',
                icon: GitBranch,
                section: 'evidence' as NavSection,
              },
              {
                title: '7-Scenario Simulator',
                desc: 'Side-by-side edge-case & comm-loss matrix',
                icon: PlayCircle,
                section: 'simulator' as NavSection,
              },
              {
                title: 'Knowledge Base & Drive',
                desc: 'Hybrid Gemini + BM25 RAG & PDF document ingestion',
                icon: BookOpen,
                section: 'knowledge' as NavSection,
              },
              {
                title: 'Mission Reports',
                desc: 'Export audited PDF, CSV & JSON mission briefs',
                icon: FileText,
                section: 'reports' as NavSection,
              },
            ].map((cap) => {
              const Icon = cap.icon;
              return (
                <button
                  key={cap.title}
                  type="button"
                  onClick={() => onNavigate(cap.section)}
                  className="flex flex-col justify-between rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3.5 text-left hover:border-sky-500/60 dark:hover:border-cyan-400/60 transition-colors"
                >
                  <div>
                    <Icon className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
                    <div className="mt-2 font-display text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {cap.title}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {cap.desc}
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-1 font-mono text-[10px] uppercase text-sky-700 dark:text-cyan-400">
                    <span>Open</span>
                    <ArrowRight className="h-3 w-3" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 4: 03. Operational Health & Mission Feed */}
      <section className="space-y-3">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            03. Operational Feeds &amp; Integrity
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Source freshness diagnostics, recent workspace events, and active mission alerts.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Data Freshness & Sources */}
          <div className="lg:col-span-5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Data Freshness &amp; Sources
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('data-sources')}
                className="text-xs text-sky-700 dark:text-cyan-400 hover:underline whitespace-nowrap"
              >
                Registry →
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

          {/* Tabbed Mission Timeline & Alerts */}
          <div className="lg:col-span-7 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-1 rounded-sm bg-slate-100 dark:bg-[#050b16] p-1 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setFeedTab('timeline')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                    feedTab === 'timeline'
                      ? 'bg-white dark:bg-[#0a1424] text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  Recent Mission Timeline ({activities.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFeedTab('alerts')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                    feedTab === 'alerts'
                      ? 'bg-white dark:bg-[#0a1424] text-amber-700 dark:text-amber-300 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  Active Alerts ({unackAlerts.length})
                </button>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('monitoring')}
                className="text-xs text-sky-700 dark:text-cyan-400 hover:underline whitespace-nowrap"
              >
                Alert Center →
              </button>
            </div>

            {feedTab === 'timeline' ? (
              <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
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
            ) : (
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {alerts.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500">No active mission alerts recorded.</div>
                ) : (
                  alerts.slice(0, 6).map((al) => (
                    <div
                      key={al.id}
                      className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800/70 pb-2 last:border-0 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <AlertTriangle
                            className={`h-3.5 w-3.5 shrink-0 ${
                              al.severity === 'CRITICAL'
                                ? 'text-rose-500'
                                : al.severity === 'WARNING'
                                ? 'text-amber-500'
                                : 'text-sky-500'
                            }`}
                          />
                          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">{al.title}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{al.description}</div>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] uppercase text-slate-500">
                        {al.acknowledged ? 'ACK' : al.severity}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Scientific Integrity Charter */}
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-900 dark:text-slate-100">Provenance &amp; Non-Fabrication Guarantee:</strong>{' '}
              <span className="text-slate-600 dark:text-slate-300">
                All metrics display explicit source timestamps, units, and uncertainty boundaries. Shadow-occluded terrain and disconnected sensors are reported as <code>UNKNOWN</code>.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('evidence')}
            className="shrink-0 font-mono text-[11px] uppercase text-sky-700 dark:text-cyan-400 hover:underline whitespace-nowrap"
          >
            Inspect Evidence Graph →
          </button>
        </div>
      </section>
    </div>
  );
}
