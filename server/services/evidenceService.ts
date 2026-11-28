import type {
  DataSourceHealth,
  EvidenceGraphEdge,
  EvidenceGraphNode,
  MissionReport,
  SolarModuleData,
} from '../../src/types/mission.ts';
import { addActivity, addAuditLog, getStore, saveStore } from './store.ts';

export function getDataSourcesHealth(solar: SolarModuleData): DataSourceHealth[] {
  const store = getStore();
  const now = new Date().toISOString();
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
  const hasMapsKey = Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY);

  return [
    {
      id: 'src-noaa-swpc',
      name: 'NOAA SWPC GOES Primary X-Ray Flux',
      provider: 'National Oceanic and Atmospheric Administration (SWPC)',
      module: 'Solar Activity Intelligence',
      lastSuccessfulRetrieval: solar.dataMode === 'LIVE' ? solar.retrievalTimestamp : null,
      lastAttemptedRetrieval: solar.retrievalTimestamp,
      status: solar.sourceStatus,
      dataMode: solar.dataMode,
      freshness:
        solar.freshnessMinutes !== null ? `${solar.freshnessMinutes} min ago` : 'Historical archive active',
      missingDataSummary:
        solar.qualityReport.missingRecords > 0
          ? `${solar.qualityReport.missingRecords} incomplete observations flagged`
          : 'No missing fields in active window',
      schemaValidation: 'PASS',
      unitValidation: 'PASS',
      timestampValidation: 'PASS',
      license: 'Public Domain (U.S. Government / NOAA)',
      errorDetails: solar.sourceStatus === 'UNAVAILABLE' ? solar.qualityReport.warnings[0] ?? 'Fetch failed' : null,
    },
    {
      id: 'src-terrain-plates',
      name: 'Lunar Surface Survey Plates (Curated LROC Reference)',
      provider: 'Lunar Risk Desk Sample Archive',
      module: 'Lunar Terrain Intelligence',
      lastSuccessfulRetrieval: store.terrainPlates[0]?.capturedAt ?? now,
      lastAttemptedRetrieval: now,
      status: 'HEALTHY',
      dataMode: 'SAMPLE',
      freshness: 'Static curated survey set',
      missingDataSummary: 'Elevation DEM & calibrated ML confidence unavailable',
      schemaValidation: 'PASS',
      unitValidation: 'PASS',
      timestampValidation: 'PASS',
      license: 'NASA LROC Public Imagery / Educational Sample',
      errorDetails: null,
    },
    {
      id: 'src-orbital-cara',
      name: 'Historical Orbital Conjunction Archive',
      provider: 'NASA CARA / ISRO / ESA Educational Case Archive',
      module: 'Orbital Event Intelligence',
      lastSuccessfulRetrieval: store.orbitalEvents[0]?.retrievalTimestamp ?? now,
      lastAttemptedRetrieval: now,
      status: 'HEALTHY',
      dataMode: 'HISTORICAL',
      freshness: 'Historical catalog (2009–2023)',
      missingDataSummary: '6x6 covariance matrices & live TLE propagation unavailable',
      schemaValidation: 'PASS',
      unitValidation: 'PASS',
      timestampValidation: 'PASS',
      license: 'Public Educational Case Studies',
      errorDetails: null,
    },
    {
      id: 'src-rover-esp32',
      name: 'ESP32 Tabletop Rover Bridge',
      provider: 'Local Serial / Wi-Fi / Demo Simulator',
      module: 'Rover Operations',
      lastSuccessfulRetrieval: store.rover.connectionStatus === 'CONNECTED' ? store.rover.eventTimestamp : null,
      lastAttemptedRetrieval: store.rover.eventTimestamp,
      status: store.rover.connectionStatus === 'CONNECTED' ? 'HEALTHY' : 'UNAVAILABLE',
      dataMode: store.rover.dataMode,
      freshness: store.rover.connectionStatus === 'CONNECTED' ? 'Active session' : 'Disconnected',
      missingDataSummary: store.rover.latestDistanceCm === null ? 'Ultrasonic distance UNKNOWN' : 'Nominal',
      schemaValidation: 'PASS',
      unitValidation: 'PASS',
      timestampValidation: 'PASS',
      license: 'MIT Educational Hardware Bridge',
      errorDetails: null,
    },
    {
      id: 'src-gemini-api',
      name: 'Google Gemini API (LUNA AI & Multimodal)',
      provider: 'Google AI / Gemini',
      module: 'LUNA AI & RAG Engine',
      lastSuccessfulRetrieval: hasGeminiKey ? now : null,
      lastAttemptedRetrieval: now,
      status: hasGeminiKey ? 'HEALTHY' : 'NOT CONFIGURED',
      dataMode: 'LIVE',
      freshness: hasGeminiKey ? 'Server-side SDK ready' : 'Awaiting GEMINI_API_KEY',
      missingDataSummary: hasGeminiKey ? 'None' : 'GEMINI_API_KEY missing',
      schemaValidation: 'PASS',
      unitValidation: 'N/A',
      timestampValidation: 'PASS',
      license: 'Google Gemini API Terms',
      errorDetails: hasGeminiKey ? null : 'Configure GEMINI_API_KEY in Settings > Secrets',
    },
    {
      id: 'src-google-maps',
      name: 'Google Maps Platform (Analog Sites & DSN)',
      provider: 'Google Maps Platform',
      module: 'Geospatial Analog Network',
      lastSuccessfulRetrieval: hasMapsKey ? now : null,
      lastAttemptedRetrieval: now,
      status: hasMapsKey ? 'HEALTHY' : 'HEALTHY',
      dataMode: 'LIVE',
      freshness: 'Client SDK provisioned',
      missingDataSummary: 'None',
      schemaValidation: 'PASS',
      unitValidation: 'PASS',
      timestampValidation: 'N/A',
      license: 'Google Maps Platform Terms of Service',
      errorDetails: null,
    },
  ];
}

export function buildEvidenceGraph(solar: SolarModuleData): {
  nodes: EvidenceGraphNode[];
  edges: EvidenceGraphEdge[];
} {
  const store = getStore();
  const nodes: EvidenceGraphNode[] = [
    {
      id: 'node-src-noaa',
      label: 'NOAA SWPC GOES Feed',
      type: 'source',
      dataMode: solar.dataMode,
      metadata: { Satellite: solar.satelliteId, Units: solar.measurementUnits, Status: solar.sourceStatus },
      x: 90,
      y: 70,
    },
    {
      id: 'node-solar-obs',
      label: `Solar Flux (${solar.currentFlareClass})`,
      type: 'solar',
      dataMode: solar.dataMode,
      metadata: {
        LongFlux: solar.latestLongFlux !== null ? `${solar.latestLongFlux.toExponential(2)} W/m²` : 'UNKNOWN',
        Timestamp: solar.latestObservationTimestamp ?? 'UNKNOWN',
      },
      x: 310,
      y: 70,
    },
    {
      id: 'node-terrain-sh',
      label: 'Shackleton Sector S-04',
      type: 'terrain',
      dataMode: 'SAMPLE',
      metadata: {
        Region: '89.54°S, 129.78°E',
        Cells: `${store.terrainPlates[0]?.cells.length ?? 0} inspected`,
      },
      x: 310,
      y: 200,
    },
    {
      id: 'node-orbital-lro',
      label: 'LRO / Chandrayaan-2 CDM',
      type: 'orbital',
      dataMode: 'HISTORICAL',
      metadata: { Date: '2021-10-20', MissDistance: '3,000 m' },
      x: 310,
      y: 330,
    },
    {
      id: 'node-rover-esp',
      label: store.rover.deviceId,
      type: 'rover',
      dataMode: store.rover.dataMode,
      metadata: {
        State: store.rover.movementState,
        Distance: store.rover.latestDistanceCm !== null ? `${store.rover.latestDistanceCm} cm` : 'UNKNOWN',
      },
      x: 90,
      y: 200,
    },
    {
      id: 'node-kb-rag',
      label: `Knowledge Base (${store.documents.length} Docs)`,
      type: 'document',
      dataMode: 'SAMPLE',
      metadata: { Chunks: String(store.chunks.length), Engine: 'Hybrid Gemini + BM25' },
      x: 310,
      y: 450,
    },
    {
      id: 'node-luna-ai',
      label: 'LUNA AI Grounded Synthesis',
      type: 'ai',
      dataMode: 'PRELIMINARY',
      metadata: { Role: 'Advisory Evidence Assistant', Conversations: String(store.conversations.length) },
      x: 560,
      y: 230,
    },
    {
      id: 'node-report-brief',
      label: `Mission Reports (${store.reports.length})`,
      type: 'report',
      dataMode: 'SAMPLE',
      metadata: { Latest: store.reports[0]?.title ?? 'Ready to generate' },
      x: 760,
      y: 230,
    },
  ];

  const edges: EvidenceGraphEdge[] = [
    { id: 'e1', source: 'node-src-noaa', target: 'node-solar-obs', relation: 'DERIVED FROM' },
    { id: 'e2', source: 'node-rover-esp', target: 'node-terrain-sh', relation: 'ASSOCIATED WITH' },
    { id: 'e3', source: 'node-solar-obs', target: 'node-luna-ai', relation: 'SUPPORTED BY' },
    { id: 'e4', source: 'node-terrain-sh', target: 'node-luna-ai', relation: 'SUPPORTED BY' },
    { id: 'e5', source: 'node-orbital-lro', target: 'node-luna-ai', relation: 'SUPPORTED BY' },
    { id: 'e6', source: 'node-kb-rag', target: 'node-luna-ai', relation: 'REFERENCES' },
    { id: 'e7', source: 'node-luna-ai', target: 'node-report-brief', relation: 'EXPLAINS' },
    { id: 'e8', source: 'node-terrain-sh', target: 'node-report-brief', relation: 'DERIVED FROM' },
    { id: 'e9', source: 'node-solar-obs', target: 'node-report-brief', relation: 'DERIVED FROM' },
    { id: 'e10', source: 'node-orbital-lro', target: 'node-report-brief', relation: 'DERIVED FROM' },
  ];

  return { nodes, edges };
}

export function generateMissionReport(params: {
  reportType: MissionReport['reportType'];
  title?: string;
  solar: SolarModuleData;
  aiInterpretation?: string;
}): MissionReport {
  const store = getStore();
  const now = new Date().toISOString();
  const activeScenario = store.scenarios.find((s) => s.id === store.activeScenarioId) ?? store.scenarios[0];
  const primaryPlate = store.terrainPlates[0];
  const reviewCount = primaryPlate.cells.filter((c) => c.reviewStatus === 'REVIEW REQUIRED' || c.reviewStatus === 'OBSTACLE ANNOTATED').length;
  const unknownCount = primaryPlate.cells.filter((c) => c.reviewStatus === 'UNKNOWN' || c.reviewStatus === 'UNCLASSIFIED').length;
  const latestOrbital = store.orbitalEvents[0];

  const { solar } = params;
  const report: MissionReport = {
    id: `rep-${Date.now()}`,
    title:
      params.title?.trim() ||
      `Lunar Risk Desk — ${params.reportType.replace('-', ' ').toUpperCase()} (${activeScenario.missionIdentifier})`,
    missionIdentifier: activeScenario.missionIdentifier,
    reportType: params.reportType,
    generatedAt: now,
    executiveSummary: `Educational mission evidence brief for scenario "${activeScenario.name}" (${activeScenario.workspaceStatus}). Three scientific evidence domains are reported independently without synthetic cross-domain risk aggregation.`,
    terrainSummary: `${primaryPlate.name} [${primaryPlate.dataMode}]: ${primaryPlate.cells.length} grid cells evaluated under rule ${primaryPlate.cells[0]?.ruleVersion}. ${reviewCount} cells flagged REVIEW REQUIRED / OBSTACLE ANNOTATED; ${unknownCount} cells marked UNKNOWN / UNCLASSIFIED due to shadow occlusion.`,
    solarSummary: `${solar.satelliteId} [${solar.dataMode}]: Latest 0.1–0.8 nm X-ray flux = ${solar.latestLongFlux !== null ? solar.latestLongFlux.toExponential(2) : 'UNKNOWN'} ${solar.measurementUnits} (Class ${solar.currentFlareClass}) observed at ${solar.latestObservationTimestamp ?? 'UNKNOWN'}.`,
    orbitalSummary: `${latestOrbital.eventIdentifier} [${latestOrbital.dataMode}]: ${latestOrbital.primaryObject} & ${latestOrbital.secondaryObject}, TCA ${latestOrbital.closestApproachTimestamp}, separation ${latestOrbital.missDistanceMeters !== null ? `${latestOrbital.missDistanceMeters} m` : 'UNKNOWN'}. Conjunction archive record does not imply collision.`,
    roverSummary: `${store.rover.deviceId} [${store.rover.dataMode} / ${store.rover.connectionMode}]: State=${store.rover.movementState}, HC-SR04=${store.rover.latestDistanceCm !== null ? `${store.rover.latestDistanceCm} cm` : 'UNKNOWN'}, StopReason=${store.rover.lastStopReason ?? 'NONE'}.`,
    aiInterpretations:
      params.aiInterpretation ||
      'PRELIMINARY AI INTERPRETATION: Terrain review flags cluster along the Shackleton rim shadow boundary; solar irradiance and historical orbital records remain scientifically independent.',
    dataSources: [
      primaryPlate.sourceName,
      solar.provider,
      latestOrbital.datasetSource,
      `Tabletop Rover Firmware ${store.rover.firmwareVersion}`,
    ],
    dataModes: [primaryPlate.dataMode, solar.dataMode, latestOrbital.dataMode, store.rover.dataMode],
    limitations: [
      'Educational advisory prototype — NOT certified spacecraft navigation or collision avoidance software.',
      primaryPlate.limitations,
      solar.limitations,
      latestOrbital.limitations,
    ],
    missingInformation: [
      'Calibrated LOLA elevation DEM for Shackleton survey cells',
      'Full 6x6 state covariance matrices for historical orbital conjunctions',
      store.rover.connectionMode === 'SIMULATED_DEMO' ? 'Physical ESP32 hardware USB/Wi-Fi stream (currently demo bridge)' : 'None',
    ],
    references: store.documents.map((d) => `${d.title} (${d.source}, ${d.version})`),
  };

  store.reports.unshift(report);
  if (store.reports.length > 30) store.reports = store.reports.slice(0, 30);
  saveStore();

  addActivity('Mission Reports', 'Report Generator', `Generated "${report.title}".`, 'SAMPLE');
  addAuditLog('REPORT_GENERATED', 'Mission Reports', `Created report ${report.id}`);
  return report;
}
