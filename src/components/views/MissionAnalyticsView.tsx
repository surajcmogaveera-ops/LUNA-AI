import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Download, Fuel, Gauge, Radio, TrendingUp } from 'lucide-react';
import type { MissionScenario, RoverStatus, SolarModuleData, TerrainPlate } from '../../types/mission.ts';
import { TruthBadge } from '../common/TruthBadge.tsx';

interface MissionAnalyticsViewProps {
  activeMissionId: string;
  activeScenario: MissionScenario;
  solar: SolarModuleData;
  rover: RoverStatus;
  terrainPlates: TerrainPlate[];
}

interface PhaseTelemetryPoint {
  missionHour: string;
  phase: 'LAUNCH_TLI' | 'TRANSIT' | 'SURFACE_OPS';
  plannedProgressPct: number;
  actualProgressPct: number;
  fuelRemainingKg: number;
  oxidizerRemainingKg: number;
  deltaVBurnedMs: number;
  powerBusW: number;
}

interface AnalyticsChartPoint {
  missionHour: string;
  hour: number;
  phase: string;
  recordType: 'SCENARIO_TREND' | 'LINEAR_PROJECTION_24H';
  plannedProgressPct: number | null;
  actualProgressPct: number | null;
  fuelRemainingKg: number | null;
  oxidizerRemainingKg: number | null;
  totalPropRemainingKg: number | null;
  deltaVBurnedMs: number | null;
  powerBusW: number | null;
  projectedProgressPct: number | null;
  projectedFuelRemainingKg: number | null;
  projectedOxidizerRemainingKg: number | null;
  projectedTotalPropRemainingKg: number | null;
}

const BASE_MISSION_SERIES: PhaseTelemetryPoint[] = [
  { missionHour: 'T+00h', phase: 'LAUNCH_TLI', plannedProgressPct: 8, actualProgressPct: 8, fuelRemainingKg: 1420, oxidizerRemainingKg: 2180, deltaVBurnedMs: 0, powerBusW: 410 },
  { missionHour: 'T+04h', phase: 'LAUNCH_TLI', plannedProgressPct: 18, actualProgressPct: 18, fuelRemainingKg: 1090, oxidizerRemainingKg: 1680, deltaVBurnedMs: 3120, powerBusW: 540 },
  { missionHour: 'T+12h', phase: 'TRANSIT', plannedProgressPct: 28, actualProgressPct: 27, fuelRemainingKg: 1075, oxidizerRemainingKg: 1658, deltaVBurnedMs: 3145, powerBusW: 590 },
  { missionHour: 'T+24h', phase: 'TRANSIT', plannedProgressPct: 40, actualProgressPct: 39, fuelRemainingKg: 1068, oxidizerRemainingKg: 1646, deltaVBurnedMs: 3162, powerBusW: 615 },
  { missionHour: 'T+48h', phase: 'TRANSIT', plannedProgressPct: 55, actualProgressPct: 54, fuelRemainingKg: 1054, oxidizerRemainingKg: 1624, deltaVBurnedMs: 3190, powerBusW: 605 },
  { missionHour: 'T+72h', phase: 'TRANSIT', plannedProgressPct: 70, actualProgressPct: 68, fuelRemainingKg: 790, oxidizerRemainingKg: 1215, deltaVBurnedMs: 4015, powerBusW: 580 },
  { missionHour: 'T+84h', phase: 'SURFACE_OPS', plannedProgressPct: 80, actualProgressPct: 77, fuelRemainingKg: 540, oxidizerRemainingKg: 830, deltaVBurnedMs: 4920, powerBusW: 495 },
  { missionHour: 'T+96h', phase: 'SURFACE_OPS', plannedProgressPct: 88, actualProgressPct: 84, fuelRemainingKg: 515, oxidizerRemainingKg: 792, deltaVBurnedMs: 4965, powerBusW: 520 },
  { missionHour: 'T+108h', phase: 'SURFACE_OPS', plannedProgressPct: 94, actualProgressPct: 89, fuelRemainingKg: 498, oxidizerRemainingKg: 766, deltaVBurnedMs: 4990, powerBusW: 535 },
  { missionHour: 'T+120h', phase: 'SURFACE_OPS', plannedProgressPct: 100, actualProgressPct: 92, fuelRemainingKg: 486, oxidizerRemainingKg: 748, deltaVBurnedMs: 5012, powerBusW: 545 },
];

function parseMissionHour(label: string): number {
  const match = label.match(/(\d+)/);
  return match ? Number(match[1]) : 0;
}

function formatMissionHour(hour: number): string {
  return `T+${hour < 10 ? `0${hour}` : hour}h`;
}

function computeLinearRegression(points: Array<{ x: number; y: number }>): { slope: number; intercept: number } {
  if (points.length === 0) return { slope: 0, intercept: 0 };
  if (points.length === 1) return { slope: 0, intercept: points[0].y };
  const n = points.length;
  const meanX = points.reduce((sum, p) => sum + p.x, 0) / n;
  const meanY = points.reduce((sum, p) => sum + p.y, 0) / n;
  let numerator = 0;
  let denominator = 0;
  for (const p of points) {
    const dx = p.x - meanX;
    numerator += dx * (p.y - meanY);
    denominator += dx * dx;
  }
  const slope = denominator !== 0 ? numerator / denominator : 0;
  const intercept = meanY - slope * meanX;
  return { slope, intercept };
}

export function MissionAnalyticsView({
  activeMissionId,
  activeScenario,
  solar,
  rover,
  terrainPlates,
}: MissionAnalyticsViewProps) {
  const [phaseFilter, setPhaseFilter] = useState<'ALL' | 'LAUNCH_TLI' | 'TRANSIT' | 'SURFACE_OPS'>('ALL');
  const [showProjection, setShowProjection] = useState<boolean>(false);

  const scenarioMultiplier = useMemo(() => {
    if (activeScenario.workspaceStatus === 'DATA UNAVAILABLE') return 0.78;
    if (activeScenario.workspaceStatus === 'REVIEW REQUIRED') return 0.94;
    if (activeScenario.workspaceStatus === 'PRELIMINARY ANALYSIS') return 0.9;
    return 1.0;
  }, [activeScenario.workspaceStatus]);

  const historicalMissionSeries = useMemo(() => {
    return BASE_MISSION_SERIES.filter((p) => phaseFilter === 'ALL' || p.phase === phaseFilter).map((pt) => {
      const adjustedActual = Math.min(100, Math.round(pt.actualProgressPct * scenarioMultiplier));
      const totalPropKg = pt.fuelRemainingKg + pt.oxidizerRemainingKg;
      return {
        ...pt,
        hour: parseMissionHour(pt.missionHour),
        actualProgressPct: adjustedActual,
        totalPropRemainingKg: totalPropKg,
      };
    });
  }, [phaseFilter, scenarioMultiplier]);

  const projectionSummary = useMemo(() => {
    const progressReg = computeLinearRegression(
      historicalMissionSeries.map((pt) => ({ x: pt.hour, y: pt.actualProgressPct }))
    );
    const fuelReg = computeLinearRegression(
      historicalMissionSeries.map((pt) => ({ x: pt.hour, y: pt.fuelRemainingKg }))
    );
    const oxidizerReg = computeLinearRegression(
      historicalMissionSeries.map((pt) => ({ x: pt.hour, y: pt.oxidizerRemainingKg }))
    );
    const totalPropReg = computeLinearRegression(
      historicalMissionSeries.map((pt) => ({ x: pt.hour, y: pt.totalPropRemainingKg }))
    );

    const lastPt = historicalMissionSeries[historicalMissionSeries.length - 1];
    const startHour = lastPt ? lastPt.hour : 120;
    const endHour = startHour + 24;

    const proj24Progress = lastPt
      ? Number(Math.min(100, Math.max(0, lastPt.actualProgressPct + progressReg.slope * 24)).toFixed(1))
      : 0;
    const proj24Fuel = lastPt
      ? Math.max(0, Math.round(lastPt.fuelRemainingKg + fuelReg.slope * 24))
      : 0;
    const proj24Oxidizer = lastPt
      ? Math.max(0, Math.round(lastPt.oxidizerRemainingKg + oxidizerReg.slope * 24))
      : 0;
    const proj24TotalProp = proj24Fuel + proj24Oxidizer;

    return {
      progressSlopePerHr: progressReg.slope,
      fuelSlopePerHr: fuelReg.slope,
      oxidizerSlopePerHr: oxidizerReg.slope,
      totalPropSlopePerHr: totalPropReg.slope,
      startHourLabel: formatMissionHour(startHour),
      endHourLabel: formatMissionHour(endHour),
      proj24Progress,
      proj24Fuel,
      proj24Oxidizer,
      proj24TotalProp,
    };
  }, [historicalMissionSeries]);

  const missionChartSeries: AnalyticsChartPoint[] = useMemo(() => {
    const basePoints: AnalyticsChartPoint[] = historicalMissionSeries.map((pt, idx) => {
      const isLastHistorical = idx === historicalMissionSeries.length - 1;
      return {
        missionHour: pt.missionHour,
        hour: pt.hour,
        phase: pt.phase,
        recordType: 'SCENARIO_TREND',
        plannedProgressPct: pt.plannedProgressPct,
        actualProgressPct: pt.actualProgressPct,
        fuelRemainingKg: pt.fuelRemainingKg,
        oxidizerRemainingKg: pt.oxidizerRemainingKg,
        totalPropRemainingKg: pt.totalPropRemainingKg,
        deltaVBurnedMs: pt.deltaVBurnedMs,
        powerBusW: pt.powerBusW,
        // Anchor dashed projection line cleanly at final historical observation
        projectedProgressPct: showProjection && isLastHistorical ? pt.actualProgressPct : null,
        projectedFuelRemainingKg: showProjection && isLastHistorical ? pt.fuelRemainingKg : null,
        projectedOxidizerRemainingKg: showProjection && isLastHistorical ? pt.oxidizerRemainingKg : null,
        projectedTotalPropRemainingKg: showProjection && isLastHistorical ? pt.totalPropRemainingKg : null,
      };
    });

    if (!showProjection || historicalMissionSeries.length === 0) {
      return basePoints;
    }

    const lastPt = historicalMissionSeries[historicalMissionSeries.length - 1];
    const stepOffsets = [6, 12, 18, 24];
    const projectedPoints: AnalyticsChartPoint[] = stepOffsets.map((dt) => {
      const futureHour = lastPt.hour + dt;
      const projProgress = Number(
        Math.min(100, Math.max(0, lastPt.actualProgressPct + projectionSummary.progressSlopePerHr * dt)).toFixed(1)
      );
      const projFuel = Math.max(0, Math.round(lastPt.fuelRemainingKg + projectionSummary.fuelSlopePerHr * dt));
      const projOx = Math.max(0, Math.round(lastPt.oxidizerRemainingKg + projectionSummary.oxidizerSlopePerHr * dt));
      return {
        missionHour: formatMissionHour(futureHour),
        hour: futureHour,
        phase: 'PROJECTED_+24H',
        recordType: 'LINEAR_PROJECTION_24H',
        plannedProgressPct: null,
        actualProgressPct: null,
        fuelRemainingKg: null,
        oxidizerRemainingKg: null,
        totalPropRemainingKg: null,
        deltaVBurnedMs: null,
        powerBusW: null,
        projectedProgressPct: projProgress,
        projectedFuelRemainingKg: projFuel,
        projectedOxidizerRemainingKg: projOx,
        projectedTotalPropRemainingKg: projFuel + projOx,
      };
    });

    return [...basePoints, ...projectedPoints];
  }, [historicalMissionSeries, projectionSummary, showProjection]);

  const roverTelemetrySeries = useMemo(() => {
    return [...rover.events]
      .reverse()
      .slice(-25)
      .map((ev, idx) => ({
        idx: idx + 1,
        time: new Date(ev.receivedTimestamp).toISOString().slice(11, 19),
        distanceCm: ev.distanceCm,
        thresholdCm: rover.obstacleThresholdCm,
        eventType: ev.eventType,
        state: ev.movementState,
      }));
  }, [rover.events, rover.obstacleThresholdCm]);

  const solarTrendSeries = useMemo(() => {
    return solar.observations.slice(-48).map((o) => ({
      time: new Date(o.timestamp).toISOString().slice(11, 16) + 'Z',
      longFlux: o.longFlux && o.longFlux > 0 ? o.longFlux : 1e-9,
      shortFlux: o.shortFlux && o.shortFlux > 0 ? o.shortFlux : 1e-9,
      flareClass: o.flareClass,
    }));
  }, [solar.observations]);

  const terrainCellDistribution = useMemo(() => {
    const counts: Record<string, number> = {
      'CLEAR FOR REVIEW': 0,
      'REVIEW REQUIRED': 0,
      'OBSTACLE ANNOTATED': 0,
      UNKNOWN: 0,
      UNCLASSIFIED: 0,
    };
    for (const plate of terrainPlates) {
      for (const cell of plate.cells) {
        counts[cell.reviewStatus] = (counts[cell.reviewStatus] ?? 0) + 1;
      }
    }
    return Object.entries(counts).map(([status, count]) => ({
      status: status.replace(' FOR REVIEW', '').replace(' ANNOTATED', ''),
      count,
    }));
  }, [terrainPlates]);

  const latestSimPoint =
    historicalMissionSeries[historicalMissionSeries.length - 1] ?? BASE_MISSION_SERIES[BASE_MISSION_SERIES.length - 1];
  const latestPropTotal = latestSimPoint.fuelRemainingKg + latestSimPoint.oxidizerRemainingKg;
  const propRemainingPct = Math.round((latestPropTotal / 3600) * 100);

  const validRoverDistances = rover.events.map((e) => e.distanceCm).filter((d): d is number => d !== null);
  const meanRoverDist =
    validRoverDistances.length > 0
      ? (validRoverDistances.reduce((acc, v) => acc + v, 0) / validRoverDistances.length).toFixed(1)
      : null;

  const handleExportAnalyticsCsv = () => {
    const header =
      'missionHour,phase,recordType,plannedProgressPct,actualProgressPct,projectedProgressPct,fuelRemainingKg,oxidizerRemainingKg,projectedFuelRemainingKg,projectedTotalPropRemainingKg,deltaVBurnedMs,powerBusW\n';
    const rows = missionChartSeries
      .map((r) =>
        [
          r.missionHour,
          r.phase,
          r.recordType,
          r.plannedProgressPct ?? '',
          r.actualProgressPct ?? '',
          r.projectedProgressPct ?? '',
          r.fuelRemainingKg ?? '',
          r.oxidizerRemainingKg ?? '',
          r.projectedFuelRemainingKg ?? '',
          r.projectedTotalPropRemainingKg ?? '',
          r.deltaVBurnedMs ?? '',
          r.powerBusW ?? '',
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeMissionId}_mission_analytics${showProjection ? '_with_24h_projection' : ''}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <BarChart3 className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Mission Analytics · Progress, Propellant & Telemetry Trends
            </h1>
            <TruthBadge mode="SIMULATED" compact />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Time-series visualization combining scenario-modeled mission progress &amp; fuel budgets with session rover ultrasonic and NOAA GOES solar telemetry trends.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1">
            {[
              { id: 'ALL', label: 'All Phases' },
              { id: 'LAUNCH_TLI', label: 'Launch / TLI' },
              { id: 'TRANSIT', label: 'Cislunar Transit' },
              { id: 'SURFACE_OPS', label: 'Surface Ops' },
            ].map((pf) => (
              <button
                key={pf.id}
                type="button"
                onClick={() => setPhaseFilter(pf.id as typeof phaseFilter)}
                className={`rounded-sm border px-2.5 py-1 font-mono text-[10px] uppercase ${
                  phaseFilter === pf.id
                    ? 'border-sky-600 bg-sky-500/15 text-sky-700 dark:border-cyan-400 dark:text-cyan-300'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                {pf.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={showProjection}
            onClick={() => setShowProjection((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1.5 font-mono text-[10px] uppercase transition-colors ${
              showProjection
                ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:border-rose-400 dark:text-rose-300'
                : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            +24h Linear Projection: {showProjection ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={handleExportAnalyticsCsv}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <TrendingUp className="h-3.5 w-3.5 text-sky-500" />
              Scenario Progress
            </span>
            <TruthBadge mode="SIMULATED" compact />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {latestSimPoint.actualProgressPct}%
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-500">
            Baseline Plan: {latestSimPoint.plannedProgressPct}% ({activeMissionId})
          </div>
        </div>

        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Fuel className="h-3.5 w-3.5 text-amber-500" />
              Modeled Propellant Reserve
            </span>
            <TruthBadge mode="SIMULATED" compact />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {latestPropTotal.toLocaleString()} kg
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-500">
            {propRemainingPct}% of 3,600 kg · ΔV Burned: {latestSimPoint.deltaVBurnedMs.toLocaleString()} m/s
          </div>
        </div>

        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Gauge className="h-3.5 w-3.5 text-emerald-500" />
              Rover Mean Clearance
            </span>
            <TruthBadge mode={rover.dataMode} compact />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {meanRoverDist !== null ? `${meanRoverDist} cm` : 'UNKNOWN'}
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-500">
            {rover.events.length} telemetry events · Threshold &lt;{rover.obstacleThresholdCm} cm
          </div>
        </div>

        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Radio className="h-3.5 w-3.5 text-violet-500" />
              Solar Telemetry Points
            </span>
            <TruthBadge mode={solar.dataMode} compact />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {solar.observations.length}
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-500">
            Latest Class: {solar.currentFlareClass} · {solar.satelliteId}
          </div>
        </div>
      </div>

      {/* +24h Linear Projection Summary Strip (when toggle ON) */}
      {showProjection && (
        <div className="rounded border border-rose-500/40 bg-rose-500/5 dark:bg-rose-950/15 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex flex-wrap items-center gap-2">
              <TrendingUp className="h-4 w-4 text-rose-500" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                +24h OLS Linear Trend Projection ({projectionSummary.startHourLabel} → {projectionSummary.endHourLabel})
              </span>
              <TruthBadge mode="PRELIMINARY" compact />
              <TruthBadge mode="SIMULATED" compact />
            </div>
            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
              Ordinary Least Squares slope across {historicalMissionSeries.length} selected historical intervals
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs">
            <div className="rounded-sm border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#0a1424]/80 px-3 py-2">
              <div className="text-[10px] uppercase text-slate-500">Progress Trend Rate</div>
              <div className="mt-0.5 font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {projectionSummary.progressSlopePerHr >= 0 ? '+' : ''}
                {projectionSummary.progressSlopePerHr.toFixed(2)}%/hr
              </div>
              <div className="text-[10px] text-rose-600 dark:text-rose-300 tabular-nums">
                At {projectionSummary.endHourLabel}: {projectionSummary.proj24Progress}%
              </div>
            </div>

            <div className="rounded-sm border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#0a1424]/80 px-3 py-2">
              <div className="text-[10px] uppercase text-slate-500">Fuel Burn Slope</div>
              <div className="mt-0.5 font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {projectionSummary.fuelSlopePerHr.toFixed(2)} kg/hr
              </div>
              <div className="text-[10px] text-amber-600 dark:text-amber-300 tabular-nums">
                At {projectionSummary.endHourLabel}: {projectionSummary.proj24Fuel.toLocaleString()} kg
              </div>
            </div>

            <div className="rounded-sm border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#0a1424]/80 px-3 py-2">
              <div className="text-[10px] uppercase text-slate-500">Oxidizer Burn Slope</div>
              <div className="mt-0.5 font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {projectionSummary.oxidizerSlopePerHr.toFixed(2)} kg/hr
              </div>
              <div className="text-[10px] text-violet-600 dark:text-violet-300 tabular-nums">
                At {projectionSummary.endHourLabel}: {projectionSummary.proj24Oxidizer.toLocaleString()} kg
              </div>
            </div>

            <div className="rounded-sm border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#0a1424]/80 px-3 py-2">
              <div className="text-[10px] uppercase text-slate-500">Total Propellant Trend</div>
              <div className="mt-0.5 font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {projectionSummary.totalPropSlopePerHr.toFixed(2)} kg/hr
              </div>
              <div className="text-[10px] text-rose-600 dark:text-rose-300 tabular-nums">
                At {projectionSummary.endHourLabel}: {projectionSummary.proj24TotalProp.toLocaleString()} kg
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Row 1: Mission Progress + Fuel Consumption */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Mission Progress &amp; Milestone Completion (%)
              </h2>
              <p className="text-[11px] text-slate-500">
                Planned baseline curve vs. active scenario progression ({activeScenario.name})
                {showProjection ? ' + 24h OLS linear trend' : ''}
              </p>
            </div>
            <TruthBadge mode="SIMULATED" compact />
          </div>

          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={missionChartSeries} margin={{ top: 10, right: 16, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="missionHour" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} unit="%" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#050b16', borderColor: '#1c2d47', fontSize: '11px', color: '#f1f5f9' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {showProjection && (
                  <ReferenceLine
                    x={projectionSummary.startHourLabel}
                    stroke="#f43f5e"
                    strokeDasharray="3 3"
                    label={{ value: '+24h Proj Start', position: 'insideTopRight', fill: '#f43f5e', fontSize: 10 }}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="plannedProgressPct"
                  name="Planned Baseline (%)"
                  fill="rgba(56,189,248,0.12)"
                  stroke="#38bdf8"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="actualProgressPct"
                  name="Scenario Milestone Progress (%)"
                  stroke="#00d5ff"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  connectNulls={false}
                />
                {showProjection && (
                  <Line
                    type="linear"
                    dataKey="projectedProgressPct"
                    name="+24h Linear Projection (%)"
                    stroke="#f43f5e"
                    strokeWidth={2.5}
                    strokeDasharray="5 5"
                    dot={{ r: 3, fill: '#f43f5e' }}
                    connectNulls={false}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Propellant Consumption &amp; Reserve Trend (kg)
              </h2>
              <p className="text-[11px] text-slate-500">
                Modeled bipropellant (Fuel + Oxidizer) reserves across TLI, LOI, and descent phases
                {showProjection ? ' + 24h OLS linear trend' : ''}
              </p>
            </div>
            <TruthBadge mode="SIMULATED" compact />
          </div>

          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={missionChartSeries} margin={{ top: 10, right: 16, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="missionHour" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} unit=" kg" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#050b16', borderColor: '#1c2d47', fontSize: '11px', color: '#f1f5f9' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {showProjection && (
                  <ReferenceLine
                    x={projectionSummary.startHourLabel}
                    stroke="#f59e0b"
                    strokeDasharray="3 3"
                    label={{ value: '+24h Proj Start', position: 'insideTopRight', fill: '#f59e0b', fontSize: 10 }}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="oxidizerRemainingKg"
                  stackId="1"
                  name="Oxidizer Remaining (kg)"
                  stroke="#8b7cff"
                  fill="rgba(139,124,255,0.25)"
                  connectNulls={false}
                />
                <Area
                  type="monotone"
                  dataKey="fuelRemainingKg"
                  stackId="1"
                  name="Fuel Remaining (kg)"
                  stroke="#f59e0b"
                  fill="rgba(245,158,11,0.25)"
                  connectNulls={false}
                />
                {showProjection && (
                  <>
                    <Line
                      type="linear"
                      dataKey="projectedTotalPropRemainingKg"
                      name="+24h Projected Total Reserve (kg)"
                      stroke="#f43f5e"
                      strokeWidth={2.5}
                      strokeDasharray="5 5"
                      dot={{ r: 3, fill: '#f43f5e' }}
                      connectNulls={false}
                    />
                    <Line
                      type="linear"
                      dataKey="projectedFuelRemainingKg"
                      name="+24h Projected Fuel (kg)"
                      stroke="#fbbf24"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={{ r: 2.5, fill: '#fbbf24' }}
                      connectNulls={false}
                    />
                  </>
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Live Telemetry Trends (Rover Ultrasonic + Solar Flux + Terrain Breakdown) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Rover Ultrasonic Distance Trend
              </h2>
              <p className="text-[11px] text-slate-500">HC-SR04 session readings vs. {rover.obstacleThresholdCm} cm stop rule</p>
            </div>
            <TruthBadge mode={rover.dataMode} compact />
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={roverTelemetrySeries} margin={{ top: 10, right: 12, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} unit=" cm" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#050b16', borderColor: '#1c2d47', fontSize: '11px', color: '#f1f5f9' }}
                />
                <ReferenceLine
                  y={rover.obstacleThresholdCm}
                  stroke="#ef4444"
                  strokeDasharray="4 4"
                  label={{ value: `Stop (${rover.obstacleThresholdCm} cm)`, fill: '#ef4444', fontSize: 10 }}
                />
                <Line
                  type="monotone"
                  dataKey="distanceCm"
                  name="HC-SR04 Distance (cm)"
                  stroke="#10b981"
                  strokeWidth={2}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Solar X-Ray Flux Trend
              </h2>
              <p className="text-[11px] text-slate-500">GOES 0.1–0.8 nm irradiance (log scale)</p>
            </div>
            <TruthBadge mode={solar.dataMode} compact />
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={solarTrendSeries} margin={{ top: 10, right: 12, bottom: 5, left: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} minTickGap={24} />
                <YAxis
                  scale="log"
                  domain={[1e-9, 1e-3]}
                  allowDataOverflow
                  tickFormatter={(v) => Number(v).toExponential(0)}
                  tick={{ fontSize: 10, fill: '#94a3b8' }}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#050b16', borderColor: '#1c2d47', fontSize: '11px', color: '#f1f5f9' }}
                  formatter={(val: unknown) => (typeof val === 'number' ? `${val.toExponential(2)} W/m²` : String(val))}
                />
                <Area
                  type="monotone"
                  dataKey="longFlux"
                  name="0.1–0.8 nm Flux"
                  stroke="#00d5ff"
                  fill="rgba(0,213,255,0.18)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Terrain Grid Classification Counts
              </h2>
              <p className="text-[11px] text-slate-500">Across {terrainPlates.length} indexed survey plates</p>
            </div>
            <TruthBadge mode="SAMPLE" compact />
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={terrainCellDistribution} margin={{ top: 10, right: 12, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="status" tick={{ fontSize: 9, fill: '#94a3b8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#050b16', borderColor: '#1c2d47', fontSize: '11px', color: '#f1f5f9' }}
                />
                <Bar dataKey="count" name="Grid Cells" fill="#0ea5e9" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
