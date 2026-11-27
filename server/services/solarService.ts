import type { SolarModuleData, SolarObservationPoint } from '../../src/types/mission.ts';
import { addActivity, getStore } from './store.ts';

interface NoaaXrayRaw {
  time_tag: string;
  satellite: number;
  flux: number;
  observed_flux?: number;
  electron_correction?: number;
  electron_contaminaton?: boolean;
  energy: string;
}

let cachedSolarData: SolarModuleData | null = null;
let lastFetchAttemptMs = 0;

export function classifyXrayFlux(longFluxWm2: number | null): string {
  if (longFluxWm2 === null || !Number.isFinite(longFluxWm2) || longFluxWm2 <= 0) return 'UNKNOWN';
  if (longFluxWm2 >= 1e-4) return `X${(longFluxWm2 / 1e-4).toFixed(1)}`;
  if (longFluxWm2 >= 1e-5) return `M${(longFluxWm2 / 1e-5).toFixed(1)}`;
  if (longFluxWm2 >= 1e-6) return `C${(longFluxWm2 / 1e-6).toFixed(1)}`;
  if (longFluxWm2 >= 1e-7) return `B${(longFluxWm2 / 1e-7).toFixed(1)}`;
  return `A${Math.max(1, longFluxWm2 / 1e-8).toFixed(1)}`;
}

const HISTORICAL_PEAKS = [
  {
    id: 'hist-x87-2024',
    date: '2024-05-14T16:51:00Z',
    flareClass: 'X8.7',
    peakFluxWm2: 8.7e-4,
    region: 'NOAA AR 3664 (West Limb)',
    notes: 'Strongest flare of Solar Cycle 25 to May 2024; historical archive benchmark.',
  },
  {
    id: 'hist-x58-2024',
    date: '2024-05-11T01:23:00Z',
    flareClass: 'X5.8',
    peakFluxWm2: 5.8e-4,
    region: 'NOAA AR 3664',
    notes: 'Associated with G5 geomagnetic storm period; historical reference record.',
  },
  {
    id: 'hist-x90-2024',
    date: '2024-10-03T12:18:00Z',
    flareClass: 'X9.0',
    peakFluxWm2: 9.0e-4,
    region: 'NOAA AR 3842',
    notes: 'Peak GOES-16 0.1–0.8 nm flux recorded by SWPC archive.',
  },
  {
    id: 'hist-m74-2023',
    date: '2023-05-09T03:54:00Z',
    flareClass: 'M7.4',
    peakFluxWm2: 7.4e-5,
    region: 'NOAA AR 3296',
    notes: 'Moderate-strong M-class solar radio blackout benchmark.',
  },
];

function buildHistoricalFallback(errorMessage: string): SolarModuleData {
  const now = new Date().toISOString();
  const baseTime = Date.parse('2024-10-03T10:00:00Z');
  const observations: SolarObservationPoint[] = [];
  const curve = [
    1.2e-6, 1.4e-6, 2.1e-6, 5.8e-6, 1.8e-5, 8.9e-5, 4.2e-4, 9.0e-4, 6.1e-4, 2.8e-4, 1.1e-4, 5.4e-5,
    2.6e-5, 1.4e-5, 8.1e-6, 4.5e-6, 2.9e-6, 2.1e-6,
  ];
  for (let i = 0; i < curve.length; i++) {
    const ts = new Date(baseTime + i * 15 * 60 * 1000).toISOString();
    const longFlux = curve[i];
    const shortFlux = Number((longFlux * 0.18).toExponential(3));
    observations.push({
      timestamp: ts,
      longFlux,
      shortFlux,
      flareClass: classifyXrayFlux(longFlux),
      satellite: 'GOES-16 (Historical Archive)',
      qualityFlag: 'VALID',
    });
  }

  return {
    satelliteId: 'GOES-16 (Historical Fallback)',
    provider: 'NOAA Space Weather Prediction Center (SWPC) — Offline Archive Fallback',
    measurementUnits: 'W/m²',
    dataMode: 'HISTORICAL',
    sourceStatus: 'UNAVAILABLE',
    retrievalTimestamp: now,
    latestObservationTimestamp: observations[observations.length - 1].timestamp,
    freshnessMinutes: null,
    latestLongFlux: observations[observations.length - 1].longFlux,
    latestShortFlux: observations[observations.length - 1].shortFlux,
    currentFlareClass: observations[observations.length - 1].flareClass,
    observations,
    qualityReport: {
      totalRecords: observations.length,
      validRecords: observations.length,
      missingRecords: 0,
      outOfRangeRecords: 0,
      duplicateTimestamps: 0,
      warnings: [
        `Live NOAA SWPC endpoint unavailable (${errorMessage}). Displaying explicitly labeled HISTORICAL archive data — NOT live observations.`,
      ],
    },
    historicalPeaks: HISTORICAL_PEAKS,
    limitations:
      'Live NOAA SWPC feed is currently unreachable. Displaying HISTORICAL archive data only. Never interpret chart values as flare forecasts.',
  };
}

export async function getSolarData(forceRefresh = false): Promise<SolarModuleData> {
  const nowMs = Date.now();
  if (!forceRefresh && cachedSolarData && nowMs - lastFetchAttemptMs < 120_000) {
    return cachedSolarData;
  }
  lastFetchAttemptMs = nowMs;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const response = await fetch('https://services.swpc.noaa.gov/json/goes/primary/xrays-7-day.json', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const raw = (await response.json()) as NoaaXrayRaw[];
    if (!Array.isArray(raw) || raw.length === 0) {
      throw new Error('Empty payload from NOAA SWPC');
    }

    // Group by time_tag pairing 0.1-0.8nm (long) and 0.05-0.4nm (short)
    const byTime = new Map<string, { longFlux: number | null; shortFlux: number | null; sat: number }>();
    let missingRecords = 0;
    let outOfRangeRecords = 0;
    let duplicateTimestamps = 0;

    for (const item of raw) {
      if (!item || typeof item.time_tag !== 'string') {
        missingRecords++;
        continue;
      }
      const parsedTime = Date.parse(item.time_tag);
      if (Number.isNaN(parsedTime)) {
        missingRecords++;
        continue;
      }
      const fluxVal = typeof item.flux === 'number' && Number.isFinite(item.flux) ? item.flux : null;
      if (fluxVal === null || fluxVal < 0 || fluxVal > 1) {
        if (fluxVal === null) missingRecords++;
        else outOfRangeRecords++;
        continue;
      }

      const existing = byTime.get(item.time_tag) ?? {
        longFlux: null,
        shortFlux: null,
        sat: item.satellite ?? 16,
      };
      if (item.energy === '0.1-0.8nm') {
        if (existing.longFlux !== null) duplicateTimestamps++;
        existing.longFlux = fluxVal;
      } else if (item.energy === '0.05-0.4nm') {
        if (existing.shortFlux !== null) duplicateTimestamps++;
        existing.shortFlux = fluxVal;
      }
      byTime.set(item.time_tag, existing);
    }

    const sortedTimestamps = Array.from(byTime.keys()).sort((a, b) => Date.parse(a) - Date.parse(b));
    // Downsample evenly if huge while keeping recent high-resolution points
    const step = Math.max(1, Math.floor(sortedTimestamps.length / 260));
    const observations: SolarObservationPoint[] = [];

    for (let i = 0; i < sortedTimestamps.length; i++) {
      if (i % step !== 0 && i < sortedTimestamps.length - 48) continue;
      const ts = sortedTimestamps[i];
      const entry = byTime.get(ts)!;
      observations.push({
        timestamp: ts,
        longFlux: entry.longFlux,
        shortFlux: entry.shortFlux,
        flareClass: classifyXrayFlux(entry.longFlux),
        satellite: `GOES-${entry.sat}`,
        qualityFlag: entry.longFlux === null ? 'MISSING' : 'VALID',
      });
    }

    const latest = observations[observations.length - 1];
    const latestMs = latest ? Date.parse(latest.timestamp) : nowMs;
    const freshnessMinutes = Math.max(0, Math.round((nowMs - latestMs) / 60000));
    const warnings: string[] = [];
    if (freshnessMinutes > 30) {
      warnings.push(`Latest NOAA observation is ${freshnessMinutes} minutes old (stale threshold: 30 min).`);
    }
    if (missingRecords > 0) {
      warnings.push(`${missingRecords} raw observation record(s) skipped due to missing or invalid fields.`);
    }

    const retrievalTs = new Date().toISOString();
    cachedSolarData = {
      satelliteId: latest?.satellite || 'GOES-Primary',
      provider: 'NOAA Space Weather Prediction Center (SWPC)',
      measurementUnits: 'W/m²',
      dataMode: 'LIVE',
      sourceStatus: freshnessMinutes > 60 ? 'DEGRADED' : 'HEALTHY',
      retrievalTimestamp: retrievalTs,
      latestObservationTimestamp: latest?.timestamp ?? null,
      freshnessMinutes,
      latestLongFlux: latest?.longFlux ?? null,
      latestShortFlux: latest?.shortFlux ?? null,
      currentFlareClass: latest?.flareClass ?? 'UNKNOWN',
      observations,
      qualityReport: {
        totalRecords: raw.length,
        validRecords: observations.length,
        missingRecords,
        outOfRangeRecords,
        duplicateTimestamps,
        warnings,
      },
      historicalPeaks: HISTORICAL_PEAKS,
      limitations:
        'NOAA GOES X-ray flux describes observed solar irradiance only. Elevated readings do not constitute an automated flare forecast.',
    };

    const store = getStore();
    if (store.activities[0]?.summary.includes('NOAA GOES') === false) {
      addActivity('Solar Intelligence', 'NOAA SWPC GOES Primary', `Retrieved ${observations.length} validated X-ray flux points (${latest?.flareClass ?? 'UNKNOWN'}).`, 'LIVE');
    }
    return cachedSolarData;
  } catch (err) {
    clearTimeout(timeout);
    const msg = err instanceof Error ? err.message : 'Network error';
    cachedSolarData = buildHistoricalFallback(msg);
    return cachedSolarData;
  }
}
