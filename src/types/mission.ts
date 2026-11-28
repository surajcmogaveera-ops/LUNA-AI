export type TruthLabel = 'LIVE' | 'SAMPLE' | 'HISTORICAL' | 'SIMULATED' | 'PRELIMINARY';

export type NavSection =
  | 'overview'
  | 'analytics'
  | 'terrain'
  | 'solar'
  | 'orbital'
  | 'rover'
  | 'luna-ai'
  | 'evidence'
  | 'simulator'
  | 'reports'
  | 'knowledge'
  | 'data-sources'
  | 'monitoring'
  | 'settings';

export type TerrainReviewStatus =
  | 'CLEAR FOR REVIEW'
  | 'REVIEW REQUIRED'
  | 'OBSTACLE ANNOTATED'
  | 'UNKNOWN'
  | 'UNCLASSIFIED';

export type SourceHealthStatus =
  | 'HEALTHY'
  | 'DEGRADED'
  | 'UNAVAILABLE'
  | 'NOT CONFIGURED'
  | 'UNKNOWN';

export type RoverMovementState =
  | 'CONNECTED'
  | 'DISCONNECTED'
  | 'IDLE'
  | 'MOVING'
  | 'STOPPED'
  | 'OBSTACLE DETECTED'
  | 'TELEMETRY UNAVAILABLE';

export interface ProvenanceRecord {
  id: string;
  module: 'terrain' | 'solar' | 'orbital' | 'rover' | 'luna-ai' | 'knowledge' | 'reports';
  target: string;
  dataMode: TruthLabel;
  status: string;
  sourceName: string;
  sourceIdentifier: string;
  sourceTimestamp: string;
  retrievalTimestamp: string;
  generationTimestamp: string;
  measurementUnits: string;
  qualityFlags: string[];
  modelOrRuleVersion: string;
  evidenceReferences: string[];
  limitations: string;
  missingFields: string[];
}

export interface TerrainGridCell {
  id: string;
  row: number;
  col: number;
  cellCode: string;
  coordinates: string | null;
  sourceImageId: string;
  annotation: string;
  reviewStatus: TerrainReviewStatus;
  detectionMethod: string;
  ruleVersion: string;
  confidence: number | null;
  confidenceNote: string;
  dataMode: TruthLabel;
  limitations: string;
  updatedAt: string;
}

export interface TerrainPlate {
  id: string;
  name: string;
  region: string;
  imageUrl: string;
  imageryType: 'LUNAR_ORBITAL' | 'TABLETOP_CAMERA' | 'USER_UPLOADED';
  dataMode: TruthLabel;
  sourceName: string;
  sourceIdentifier: string;
  resolution: string;
  solarIncidenceDeg: number | null;
  coordinatesAvailable: boolean;
  centerCoordinates: string | null;
  capturedAt: string;
  limitations: string;
  cells: TerrainGridCell[];
  customMarkers: Array<{
    id: string;
    xPct: number;
    yPct: number;
    label: string;
    note: string;
    createdAt: string;
    author: string;
  }>;
}

export interface SolarObservationPoint {
  timestamp: string;
  shortFlux: number | null; // 0.05-0.4 nm (W/m^2)
  longFlux: number | null;  // 0.1-0.8 nm (W/m^2)
  flareClass: string;
  satellite: string;
  qualityFlag: 'VALID' | 'MISSING' | 'OUT_OF_RANGE' | 'STALE';
}

export interface SolarModuleData {
  satelliteId: string;
  provider: string;
  measurementUnits: string;
  dataMode: TruthLabel;
  sourceStatus: SourceHealthStatus;
  retrievalTimestamp: string;
  latestObservationTimestamp: string | null;
  freshnessMinutes: number | null;
  latestLongFlux: number | null;
  latestShortFlux: number | null;
  currentFlareClass: string;
  observations: SolarObservationPoint[];
  qualityReport: {
    totalRecords: number;
    validRecords: number;
    missingRecords: number;
    outOfRangeRecords: number;
    duplicateTimestamps: number;
    warnings: string[];
  };
  historicalPeaks: Array<{
    id: string;
    date: string;
    flareClass: string;
    peakFluxWm2: number;
    region: string;
    notes: string;
  }>;
  limitations: string;
}

export interface OrbitalConjunctionEvent {
  id: string;
  eventIdentifier: string;
  primaryObject: string;
  secondaryObject: string;
  eventDate: string;
  closestApproachTimestamp: string;
  missDistanceMeters: number | null;
  relativeVelocityKmS: number | null;
  orbitalRegime: 'LEO' | 'LUNAR_ORBIT' | 'CISLUNAR' | 'GEO';
  datasetSource: string;
  retrievalTimestamp: string;
  classification: string;
  dataMode: TruthLabel;
  reviewStatus: string;
  timeline: Array<{
    timestamp: string;
    stage: string;
    detail: string;
  }>;
  unavailableFields: string[];
  historicalContext: string;
  interpretation: string;
  limitations: string;
  orbitalElements?: {
    semiMajorAxisKm: number;
    inclinationDeg: number;
    eccentricity: number;
    altitudeKm: number;
  };
}

export interface RoverTelemetryEvent {
  id: string;
  deviceId: string;
  eventType: 'TELEMETRY' | 'COMMAND' | 'OBSTACLE_STOP' | 'HEARTBEAT_STOP' | 'CONNECTION';
  receivedTimestamp: string;
  distanceCm: number | null;
  unit: string;
  movementState: RoverMovementState;
  stopReason: string | null;
  connectionMode: 'USB_SERIAL' | 'WIFI_BRIDGE' | 'SIMULATED_DEMO' | 'OFFLINE';
  dataMode: TruthLabel;
  dataQuality: 'VALID' | 'UNKNOWN' | 'STALE';
}

export interface RoverStatus {
  deviceId: string;
  connectionStatus: 'CONNECTED' | 'DISCONNECTED';
  connectionMode: 'USB_SERIAL' | 'WIFI_BRIDGE' | 'SIMULATED_DEMO' | 'OFFLINE';
  dataMode: TruthLabel;
  latestDistanceCm: number | null;
  measurementUnit: 'cm';
  movementState: RoverMovementState;
  lastEvent: string;
  lastStopReason: string | null;
  eventTimestamp: string;
  freshnessSeconds: number | null;
  sensorQuality: 'NOMINAL' | 'DEGRADED' | 'UNKNOWN';
  firmwareVersion: string;
  obstacleThresholdCm: number;
  batteryVoltage: number | null;
  events: RoverTelemetryEvent[];
  snapshots: Array<{
    id: string;
    timestamp: string;
    imageUrl: string;
    mode: TruthLabel;
    note: string;
  }>;
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  source: string;
  version: string;
  license: string;
  uploadedAt: string;
  mimeType: string;
  chunkCount: number;
  embeddingStatus: 'EMBEDDED_GEMINI' | 'LEXICAL_FALLBACK' | 'PENDING';
  wordCount: number;
  summary: string;
  driveFileId?: string;
}

export interface RetrievedChunk {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  source: string;
  version: string;
  page: number;
  section: string;
  text: string;
  score: number;
  retrievalMethod: 'HYBRID_GEMINI_EMBEDDING' | 'BM25_LEXICAL_FALLBACK';
}

export interface LunaChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  model?: string;
  thinkingMode?: boolean;
  citations?: RetrievedChunk[];
  evidenceRefs?: string[];
  limitations?: string;
  latencyMs?: number;
}

export interface LunaConversation {
  id: string;
  title: string;
  model: string;
  createdAt: string;
  updatedAt: string;
  messages: LunaChatMessage[];
}

export interface DataSourceHealth {
  id: string;
  name: string;
  provider: string;
  module: string;
  lastSuccessfulRetrieval: string | null;
  lastAttemptedRetrieval: string | null;
  status: SourceHealthStatus;
  dataMode: TruthLabel;
  freshness: string;
  missingDataSummary: string;
  schemaValidation: 'PASS' | 'WARN' | 'FAIL' | 'N/A';
  unitValidation: 'PASS' | 'WARN' | 'FAIL' | 'N/A';
  timestampValidation: 'PASS' | 'WARN' | 'FAIL' | 'N/A';
  license: string;
  errorDetails: string | null;
}

export interface MissionAlert {
  id: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  sourceModule: string;
  timestamp: string;
  title: string;
  description: string;
  relatedEvidenceId: string | null;
  acknowledged: boolean;
  suggestedInvestigation: string;
}

export interface MissionScenario {
  id: string;
  name: string;
  missionIdentifier: string;
  description: string;
  dataModes: {
    terrain: TruthLabel;
    solar: TruthLabel;
    orbital: TruthLabel;
    rover: TruthLabel;
  };
  workspaceStatus:
    | 'INFORMATION AVAILABLE'
    | 'REVIEW REQUIRED'
    | 'DATA UNAVAILABLE'
    | 'PRELIMINARY ANALYSIS'
    | 'HISTORICAL INFORMATION';
  statusReason: string;
  inputEvidence: string[];
  expectedBehavior: string;
  reviewQuestions: string[];
  observedResults: string;
  limitations: string;
}

export interface MissionReport {
  id: string;
  title: string;
  missionIdentifier: string;
  reportType: 'mission-overview' | 'terrain' | 'solar' | 'orbital' | 'rover' | 'ai-summary' | 'complete-brief';
  generatedAt: string;
  executiveSummary: string;
  terrainSummary: string;
  solarSummary: string;
  orbitalSummary: string;
  roverSummary: string;
  aiInterpretations: string;
  dataSources: string[];
  dataModes: string[];
  limitations: string[];
  missingInformation: string[];
  references: string[];
}

export interface EvidenceGraphNode {
  id: string;
  label: string;
  type: 'terrain' | 'solar' | 'orbital' | 'rover' | 'document' | 'ai' | 'report' | 'source';
  dataMode: TruthLabel;
  metadata: Record<string, string>;
  x: number;
  y: number;
}

export interface EvidenceGraphEdge {
  id: string;
  source: string;
  target: string;
  relation: 'DERIVED FROM' | 'SUPPORTED BY' | 'REFERENCES' | 'ASSOCIATED WITH' | 'EXPLAINS' | 'UPDATED BY';
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  module: string;
  source: string;
  summary: string;
  dataMode: TruthLabel;
}
