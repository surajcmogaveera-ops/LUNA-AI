import fs from 'fs';
import path from 'path';
import type {
  ActivityEvent,
  DataSourceHealth,
  KnowledgeDocument,
  LunaConversation,
  MissionAlert,
  MissionReport,
  MissionScenario,
  OrbitalConjunctionEvent,
  ProvenanceRecord,
  RoverStatus,
  TerrainPlate,
} from '../../src/types/mission.ts';

export interface DocumentChunkRecord {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  source: string;
  version: string;
  page: number;
  section: string;
  text: string;
  embedding: number[] | null;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  module: string;
  detail: string;
  actor: string;
}

export interface LunarStoreData {
  activeMissionId: string;
  activeScenarioId: string;
  terrainPlates: TerrainPlate[];
  orbitalEvents: OrbitalConjunctionEvent[];
  rover: RoverStatus;
  documents: KnowledgeDocument[];
  chunks: DocumentChunkRecord[];
  conversations: LunaConversation[];
  reports: MissionReport[];
  alerts: MissionAlert[];
  provenance: ProvenanceRecord[];
  scenarios: MissionScenario[];
  activities: ActivityEvent[];
  auditLogs: AuditLogEntry[];
  sourceHealthOverrides: Record<string, Partial<DataSourceHealth>>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'lunar_store.json');

function createInitialData(): LunarStoreData {
  const now = new Date().toISOString();

  const terrainPlates: TerrainPlate[] = [
    {
      id: 'plate-shackleton',
      name: 'Shackleton Crater Rim — Sector S-04',
      region: 'Lunar South Pole (89.54°S, 129.78°E)',
      imageUrl: '/src/assets/images/lunar_shackleton_rim_1795814300191.jpg',
      imageryType: 'LUNAR_ORBITAL',
      dataMode: 'SAMPLE',
      sourceName: 'Lunar Risk Desk Curated LROC Reference Plate',
      sourceIdentifier: 'LRD-LROC-SHACKLETON-S04',
      resolution: '1.5 m/px illustrative survey plate',
      solarIncidenceDeg: 88.6,
      coordinatesAvailable: true,
      centerCoordinates: '89.54°S, 129.78°E',
      capturedAt: '2025-09-14T08:42:00Z',
      limitations:
        'Curated SAMPLE orbital imagery plate for educational terrain review. Not certified for spacecraft landing or hazard avoidance navigation.',
      customMarkers: [
        {
          id: 'mk-1',
          xPct: 62,
          yPct: 48,
          label: 'PSR Shadow Boundary',
          note: 'Steep illumination gradient into Permanently Shadowed Region.',
          createdAt: now,
          author: 'Mission Reviewer',
        },
      ],
      cells: [
        {
          id: 'sh-a1',
          row: 0,
          col: 0,
          cellCode: 'A1',
          coordinates: '89.52°S, 129.60°E',
          sourceImageId: 'plate-shackleton',
          annotation: 'Highland rim regolith with dispersed 1–2m micro-craters.',
          reviewStatus: 'CLEAR FOR REVIEW',
          detectionMethod: 'Rule-based contrast & crater density heuristic',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Confidence omitted: heuristic labeler is uncalibrated.',
          dataMode: 'SAMPLE',
          limitations: 'Heuristic annotation only; no elevation DEM attached.',
          updatedAt: now,
        },
        {
          id: 'sh-a2',
          row: 0,
          col: 1,
          cellCode: 'A2',
          coordinates: '89.52°S, 129.70°E',
          sourceImageId: 'plate-shackleton',
          annotation: 'Moderate crater rim basin edge; shallow slope transition.',
          reviewStatus: 'CLEAR FOR REVIEW',
          detectionMethod: 'Rule-based contrast & crater density heuristic',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Confidence omitted: heuristic labeler is uncalibrated.',
          dataMode: 'SAMPLE',
          limitations: 'Requires stereoscopic DEM verification before surface traverse.',
          updatedAt: now,
        },
        {
          id: 'sh-a3',
          row: 0,
          col: 2,
          cellCode: 'A3',
          coordinates: '89.52°S, 129.82°E',
          sourceImageId: 'plate-shackleton',
          annotation: 'Crater terrace boundary with sharp shadow contrast.',
          reviewStatus: 'REVIEW REQUIRED',
          detectionMethod: 'Shadow-ratio gradient threshold (>0.62)',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Qualitative threshold trigger; no probabilistic score.',
          dataMode: 'SAMPLE',
          limitations: 'Low solar elevation exaggerates apparent relief.',
          updatedAt: now,
        },
        {
          id: 'sh-a4',
          row: 0,
          col: 3,
          cellCode: 'A4',
          coordinates: '89.52°S, 129.94°E',
          sourceImageId: 'plate-shackleton',
          annotation: 'Isolated boulder field near upper eastern ridge.',
          reviewStatus: 'OBSTACLE ANNOTATED',
          detectionMethod: 'Human-verified morphological annotation',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Expert annotation flag; not an automated classifier.',
          dataMode: 'SAMPLE',
          limitations: 'Boulder height unmeasured without shadow-length calibration.',
          updatedAt: now,
        },
        {
          id: 'sh-b1',
          row: 1,
          col: 0,
          cellCode: 'B1',
          coordinates: '89.54°S, 129.60°E',
          sourceImageId: 'plate-shackleton',
          annotation: 'Rough hummocky ejecta blanket with clustered blocks.',
          reviewStatus: 'REVIEW REQUIRED',
          detectionMethod: 'Texture variance & shadow cluster detector',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Qualitative variance flag.',
          dataMode: 'SAMPLE',
          limitations: 'Sub-pixel hazards (<1.5 m) cannot be resolved.',
          updatedAt: now,
        },
        {
          id: 'sh-b2',
          row: 1,
          col: 1,
          cellCode: 'B2',
          coordinates: '89.54°S, 129.70°E',
          sourceImageId: 'plate-shackleton',
          annotation: 'Crater rim crestline; steep inner wall drop-off.',
          reviewStatus: 'OBSTACLE ANNOTATED',
          detectionMethod: 'Human-verified morphological annotation',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Manual boundary flag.',
          dataMode: 'SAMPLE',
          limitations: 'Exact slope angle requires LOLA altimetry overlay.',
          updatedAt: now,
        },
        {
          id: 'sh-b3',
          row: 1,
          col: 2,
          cellCode: 'B3',
          coordinates: '89.54°S, 129.82°E',
          sourceImageId: 'plate-shackleton',
          annotation: 'Permanently Shadowed Region interior — zero optical return.',
          reviewStatus: 'UNKNOWN',
          detectionMethod: 'Optical saturation / low-DN mask (<5% albedo)',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Optical sensor occluded by shadow.',
          dataMode: 'SAMPLE',
          limitations: 'Optical imagery cannot characterize permanently shadowed terrain.',
          updatedAt: now,
        },
        {
          id: 'sh-b4',
          row: 1,
          col: 3,
          cellCode: 'B4',
          coordinates: '89.54°S, 129.94°E',
          sourceImageId: 'plate-shackleton',
          annotation: 'Deep crater interior shadow wall; optical data unavailable.',
          reviewStatus: 'UNKNOWN',
          detectionMethod: 'Optical saturation / low-DN mask',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Shadow occlusion.',
          dataMode: 'SAMPLE',
          limitations: 'Requires radar or thermal radiometry for terrain assessment.',
          updatedAt: now,
        },
        {
          id: 'sh-c1',
          row: 2,
          col: 0,
          cellCode: 'C1',
          coordinates: '89.56°S, 129.60°E',
          sourceImageId: 'plate-shackleton',
          annotation: 'Sunlit ridge corridor with small scattered depressions.',
          reviewStatus: 'CLEAR FOR REVIEW',
          detectionMethod: 'Rule-based contrast heuristic',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Qualitative heuristic.',
          dataMode: 'SAMPLE',
          limitations: 'Sample plate; verify bearing capacity independently.',
          updatedAt: now,
        },
        {
          id: 'sh-c2',
          row: 2,
          col: 1,
          cellCode: 'C2',
          coordinates: '89.56°S, 129.70°E',
          sourceImageId: 'plate-shackleton',
          annotation: 'Rim escarpment transition with rocky talus.',
          reviewStatus: 'REVIEW REQUIRED',
          detectionMethod: 'Edge gradient heuristic',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Qualitative heuristic.',
          dataMode: 'SAMPLE',
          limitations: 'Slope angle unverified.',
          updatedAt: now,
        },
        {
          id: 'sh-c3',
          row: 2,
          col: 2,
          cellCode: 'C3',
          coordinates: '89.56°S, 129.82°E',
          sourceImageId: 'plate-shackleton',
          annotation: 'Unilluminated crater floor sector.',
          reviewStatus: 'UNKNOWN',
          detectionMethod: 'Low-DN optical mask',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'No optical signal.',
          dataMode: 'SAMPLE',
          limitations: 'Shadow occlusion.',
          updatedAt: now,
        },
        {
          id: 'sh-c4',
          row: 2,
          col: 3,
          cellCode: 'C4',
          coordinates: '89.56°S, 129.94°E',
          sourceImageId: 'plate-shackleton',
          annotation: 'Unclassified deep shadow region.',
          reviewStatus: 'UNCLASSIFIED',
          detectionMethod: 'Automated optical coverage check',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Insufficient photons.',
          dataMode: 'SAMPLE',
          limitations: 'No active illumination.',
          updatedAt: now,
        },
      ],
    },
    {
      id: 'plate-tranquillitatis',
      name: 'Mare Tranquillitatis — Survey Plate LTO-60B',
      region: 'Equatorial Basaltic Plain (8.5°N, 30.2°E)',
      imageUrl: '/src/assets/images/lunar_mare_tranquillitatis_1795814300969.jpg',
      imageryType: 'LUNAR_ORBITAL',
      dataMode: 'SAMPLE',
      sourceName: 'Lunar Risk Desk Curated Mare Survey',
      sourceIdentifier: 'LRD-MARE-LTO60B',
      resolution: '1.2 m/px',
      solarIncidenceDeg: 11.4,
      coordinatesAvailable: true,
      centerCoordinates: '8.50°N, 30.20°E',
      capturedAt: '2025-06-21T14:15:00Z',
      limitations: 'Curated SAMPLE survey plate illustrating mare basalt crater distribution.',
      customMarkers: [],
      cells: [
        {
          id: 'mt-a1',
          row: 0,
          col: 0,
          cellCode: 'A1',
          coordinates: '8.8°N, 29.8°E',
          sourceImageId: 'plate-tranquillitatis',
          annotation: 'Smooth mare regolith plain with sparse <50m craters.',
          reviewStatus: 'CLEAR FOR REVIEW',
          detectionMethod: 'Crater density baseline rule',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Qualitative assessment.',
          dataMode: 'SAMPLE',
          limitations: 'Sub-meter rocks not resolved at 1.2 m/px.',
          updatedAt: now,
        },
        {
          id: 'mt-a2',
          row: 0,
          col: 1,
          cellCode: 'A2',
          coordinates: '8.8°N, 30.1°E',
          sourceImageId: 'plate-tranquillitatis',
          annotation: 'Arago crater ejecta rays and secondary crater clusters.',
          reviewStatus: 'REVIEW REQUIRED',
          detectionMethod: 'Albedo ray & secondary cluster annotation',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Manual survey note.',
          dataMode: 'SAMPLE',
          limitations: 'Ejecta block distribution varies locally.',
          updatedAt: now,
        },
        {
          id: 'mt-a3',
          row: 0,
          col: 2,
          cellCode: 'A3',
          coordinates: '8.8°N, 30.4°E',
          sourceImageId: 'plate-tranquillitatis',
          annotation: 'Lamont wrinkle ridge structure; subtle topographic undulation.',
          reviewStatus: 'REVIEW REQUIRED',
          detectionMethod: 'Structural lineament annotation',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Manual annotation.',
          dataMode: 'SAMPLE',
          limitations: 'Vertical relief requires altimetry.',
          updatedAt: now,
        },
        {
          id: 'mt-a4',
          row: 0,
          col: 3,
          cellCode: 'A4',
          coordinates: '8.8°N, 30.7°E',
          sourceImageId: 'plate-tranquillitatis',
          annotation: 'Jansen crater rim and deep western wall shadow.',
          reviewStatus: 'OBSTACLE ANNOTATED',
          detectionMethod: 'Crater rim boundary rule',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Boundary flag.',
          dataMode: 'SAMPLE',
          limitations: 'Wall slope >25° estimated qualitatively.',
          updatedAt: now,
        },
      ],
    },
    {
      id: 'plate-tycho',
      name: 'Tycho Crater Central Peak — Sector T-09',
      region: 'Southern Highlands (43.31°S, 11.36°W)',
      imageUrl: '/src/assets/images/lunar_tycho_crater_1795814302809.jpg',
      imageryType: 'LUNAR_ORBITAL',
      dataMode: 'SAMPLE',
      sourceName: 'Lunar Risk Desk Highland Geology Plate',
      sourceIdentifier: 'LRD-TYCHO-T09',
      resolution: '0.9 m/px',
      solarIncidenceDeg: 28.0,
      coordinatesAvailable: true,
      centerCoordinates: '43.31°S, 11.36°W',
      capturedAt: '2025-07-08T19:00:00Z',
      limitations: 'Curated SAMPLE plate; extreme relief not suitable for wheeled traverse.',
      customMarkers: [],
      cells: [
        {
          id: 'ty-a1',
          row: 0,
          col: 0,
          cellCode: 'A1',
          coordinates: '43.28°S, 11.42°W',
          sourceImageId: 'plate-tycho',
          annotation: 'Terraced slump blocks along western inner crater wall.',
          reviewStatus: 'OBSTACLE ANNOTATED',
          detectionMethod: 'Terrace scarp annotation',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Manual survey flag.',
          dataMode: 'SAMPLE',
          limitations: 'Extreme slope gradients.',
          updatedAt: now,
        },
        {
          id: 'ty-a2',
          row: 0,
          col: 1,
          cellCode: 'A2',
          coordinates: '43.31°S, 11.36°W',
          sourceImageId: 'plate-tycho',
          annotation: 'Central peak fractured anorthositic bedrock & boulder scree.',
          reviewStatus: 'OBSTACLE ANNOTATED',
          detectionMethod: 'Bedrock outcrop annotation',
          ruleVersion: 'LRD-TERRAIN-R1.4',
          confidence: null,
          confidenceNote: 'Manual survey flag.',
          dataMode: 'SAMPLE',
          limitations: 'High rockfall hazard.',
          updatedAt: now,
        },
      ],
    },
    {
      id: 'plate-tabletop',
      name: 'Tabletop Lunar Simulation Mat — Bench Overhead',
      region: 'Educational Robotics Testbed (60 cm × 60 cm Mat)',
      imageUrl: '/src/assets/images/tabletop_rover_demo_1795814301822.jpg',
      imageryType: 'TABLETOP_CAMERA',
      dataMode: 'SAMPLE',
      sourceName: 'Tabletop Rover Overhead Lab Camera (Reference Capture)',
      sourceIdentifier: 'TBL-CAM-REF-01',
      resolution: '1280×960 px (approx 0.5 mm/px)',
      solarIncidenceDeg: null,
      coordinatesAvailable: false,
      centerCoordinates: null,
      capturedAt: now,
      limitations:
        'TABLETOP DEMONSTRATION IMAGERY — Not lunar orbital data. Local grid coordinates (A1–F8) correspond strictly to physical lab mat.',
      customMarkers: [],
      cells: [
        {
          id: 'tb-e5',
          row: 0,
          col: 0,
          cellCode: 'D4–E5',
          coordinates: 'Mat Grid (35 cm, 35 cm)',
          sourceImageId: 'plate-tabletop',
          annotation: 'ESP32 2WD demonstrator rover positioned along central track.',
          reviewStatus: 'CLEAR FOR REVIEW',
          detectionMethod: 'Tabletop calibration marker check',
          ruleVersion: 'TBL-DEMO-1.0',
          confidence: null,
          confidenceNote: 'Reference bench frame.',
          dataMode: 'SAMPLE',
          limitations: 'Tabletop indoor setup only.',
          updatedAt: now,
        },
        {
          id: 'tb-f7',
          row: 0,
          col: 1,
          cellCode: 'F7',
          coordinates: 'Mat Grid (52 cm, 48 cm)',
          sourceImageId: 'plate-tabletop',
          annotation: 'ROCK 1 foam obstacle placed directly in HC-SR04 forward cone.',
          reviewStatus: 'OBSTACLE ANNOTATED',
          detectionMethod: 'HC-SR04 Ultrasonic threshold (<18 cm) + visual tag',
          ruleVersion: 'TBL-DEMO-1.0',
          confidence: null,
          confidenceNote: 'Physical ultrasonic threshold trigger.',
          dataMode: 'SAMPLE',
          limitations: 'Foam rock target for tabletop stop verification.',
          updatedAt: now,
        },
      ],
    },
  ];

  const orbitalEvents: OrbitalConjunctionEvent[] = [
    {
      id: 'orb-lro-ch2-2021',
      eventIdentifier: 'CDM-HIST-LUNAR-2021-1020',
      primaryObject: 'Lunar Reconnaissance Orbiter (LRO, NORAD 35315)',
      secondaryObject: 'Chandrayaan-2 Orbiter (CH2O, NORAD 44441)',
      eventDate: '2021-10-20',
      closestApproachTimestamp: '2021-10-20T05:45:00Z',
      missDistanceMeters: 3000,
      relativeVelocityKmS: 1.68,
      orbitalRegime: 'LUNAR_ORBIT',
      datasetSource: 'ISRO / NASA Historical Mission Operations Public Release',
      retrievalTimestamp: now,
      classification: 'Historical Lunar Orbit Conjunction & Avoidance Maneuver',
      dataMode: 'HISTORICAL',
      reviewStatus: 'HISTORICAL ARCHIVE VERIFIED',
      timeline: [
        {
          timestamp: '2021-10-18T11:20:00Z',
          stage: 'Initial Screening',
          detail: 'Predicted close approach near lunar north pole flagged during routine ephemeris screening.',
        },
        {
          timestamp: '2021-10-18T15:02:00Z',
          stage: 'Avoidance Maneuver Executed',
          detail: 'Chandrayaan-2 Orbiter performed an orbit-raising collision avoidance maneuver (CAM) in coordination with NASA JPL.',
        },
        {
          timestamp: '2021-10-20T05:45:00Z',
          stage: 'Nominal Closest Approach Window',
          detail: 'Spacecraft passed safely with >3 km radial separation; no collision occurred.',
        },
      ],
      unavailableFields: ['Covariance matrix (6x6)', 'Exact post-CAM miss uncertainty sigma'],
      historicalContext:
        'Publicly documented 2021 coordination between ISRO and NASA JPL when two active lunar polar orbiters had overlapping orbital planes.',
      interpretation:
        'Demonstrates that cislunar/lunar orbiters require coordinated ephemeris sharing even in low-traffic regimes. Conjunction records document preventive maneuvers, not collisions.',
      limitations:
        'HISTORICAL public summary record. Covariance ellipsoid and raw CCSDS Conjunction Data Message (CDM) parameters are not published in full.',
      orbitalElements: {
        semiMajorAxisKm: 1838,
        inclinationDeg: 89.8,
        eccentricity: 0.012,
        altitudeKm: 100,
      },
    },
    {
      id: 'orb-capstone-lro-2023',
      eventIdentifier: 'CDM-HIST-LUNAR-2023-0412',
      primaryObject: 'CAPSTONE CubeSat (NORAD 52946)',
      secondaryObject: 'Lunar Reconnaissance Orbiter (LRO, NORAD 35315)',
      eventDate: '2023-04-12',
      closestApproachTimestamp: '2023-04-12T14:18:30Z',
      missDistanceMeters: 14200,
      relativeVelocityKmS: 2.14,
      orbitalRegime: 'CISLUNAR',
      datasetSource: 'NASA CARA / Cislunar Ephemeris Educational Case Study',
      retrievalTimestamp: now,
      classification: 'Cislunar NRHO Crossing Screening Event',
      dataMode: 'HISTORICAL',
      reviewStatus: 'HISTORICAL ARCHIVE',
      timeline: [
        {
          timestamp: '2023-04-10T09:00:00Z',
          stage: 'NRHO Periselene Screening',
          detail: 'Routine screening identified nominal trajectory crossing near perilune corridor.',
        },
        {
          timestamp: '2023-04-11T16:30:00Z',
          stage: 'Ephemeris Refinement',
          detail: 'Updated DSN radiometric tracking confirmed 14.2 km separation; no maneuver required.',
        },
        {
          timestamp: '2023-04-12T14:18:30Z',
          stage: 'Time of Closest Approach (TCA)',
          detail: 'Safe passage confirmed at 14.2 km separation.',
        },
      ],
      unavailableFields: ['Real-time DSN Doppler residual vector'],
      historicalContext:
        'Near-Rectilinear Halo Orbit (NRHO) operations cross polar low-lunar-orbit altitudes near perilune, making cislunar conjunction screening essential for Artemis Gateway.',
      interpretation:
        'Illustrates screening vs. maneuver threshold decision-making when separation exceeds safety criteria.',
      limitations: 'HISTORICAL educational reference record; not live tracking telemetry.',
      orbitalElements: {
        semiMajorAxisKm: 36500,
        inclinationDeg: 90.0,
        eccentricity: 0.89,
        altitudeKm: 1650,
      },
    },
    {
      id: 'orb-iridium-cosmos-2009',
      eventIdentifier: 'CDM-HIST-LEO-2009-0210',
      primaryObject: 'Iridium 33 (Active Comm Satellite, NORAD 24946)',
      secondaryObject: 'Cosmos 2251 (Defunct Russian Satellite, NORAD 22675)',
      eventDate: '2009-02-10',
      closestApproachTimestamp: '2009-02-10T16:56:00Z',
      missDistanceMeters: 0,
      relativeVelocityKmS: 11.7,
      orbitalRegime: 'LEO',
      datasetSource: 'NASA Orbital Debris Quarterly / Space-Track Historical Archive',
      retrievalTimestamp: now,
      classification: 'Historical Hypervelocity Collision Benchmark (LEO)',
      dataMode: 'HISTORICAL',
      reviewStatus: 'HISTORICAL BENCHMARK',
      timeline: [
        {
          timestamp: '2009-02-10T16:56:00Z',
          stage: 'Collision Event',
          detail: 'Hypervelocity impact at 789 km altitude over northern Siberia; generated >2,000 trackable fragments.',
        },
        {
          timestamp: '2009-02-11T04:00:00Z',
          stage: 'Debris Cloud Cataloged',
          detail: 'US Space Surveillance Network began cataloging debris clouds across 700–900 km shells.',
        },
      ],
      unavailableFields: ['Pre-event covariance matrix from 2009 TLE screening'],
      historicalContext:
        'The landmark 2009 intact-satellite collision that catalyzed modern automated Conjunction Assessment Risk Analysis (CARA) and ephemeris sharing.',
      interpretation:
        'Benchmark reference for why conjunction screening and covariance uncertainty analysis are critical before orbital insertion or LEO transit.',
      limitations: 'HISTORICAL benchmark event from 2009.',
      orbitalElements: {
        semiMajorAxisKm: 7167,
        inclinationDeg: 86.4,
        eccentricity: 0.0012,
        altitudeKm: 789,
      },
    },
    {
      id: 'orb-sentinel1a-2016',
      eventIdentifier: 'CDM-HIST-LEO-2016-0823',
      primaryObject: 'Sentinel-1A (ESA Copernicus SAR, NORAD 39634)',
      secondaryObject: 'Untracked Millimeter-Scale Debris Particle',
      eventDate: '2016-08-23',
      closestApproachTimestamp: '2016-08-23T17:07:23Z',
      missDistanceMeters: null,
      relativeVelocityKmS: 10.4,
      orbitalRegime: 'LEO',
      datasetSource: 'ESA Space Debris Office Historical Case Report',
      retrievalTimestamp: now,
      classification: 'Historical Sub-Catalog Particle Impact',
      dataMode: 'HISTORICAL',
      reviewStatus: 'HISTORICAL ARCHIVE',
      timeline: [
        {
          timestamp: '2016-08-23T17:07:23Z',
          stage: 'Power & Attitude Anomaly',
          detail: 'Sudden small power drop and attitude transient detected on Sentinel-1A solar array.',
        },
        {
          timestamp: '2016-08-24T12:00:00Z',
          stage: 'Onboard Camera Inspection',
          detail: 'Array inspection camera confirmed a ~40 cm impact crater on solar wing; spacecraft remained operational.',
        },
      ],
      unavailableFields: ['Pre-event CDM (object below radar tracking threshold)', 'Miss distance'],
      historicalContext:
        'Highlights the observability limit of ground-based radar catalogs: millimeter-scale fragments cannot be tracked via Conjunction Data Messages.',
      interpretation:
        'Demonstrates explicit uncertainty boundaries—absence of a CDM warning does not guarantee zero debris flux.',
      limitations: 'Sub-catalog particle size and pre-impact trajectory are UNKNOWN.',
      orbitalElements: {
        semiMajorAxisKm: 7071,
        inclinationDeg: 98.18,
        eccentricity: 0.0001,
        altitudeKm: 693,
      },
    },
  ];

  const rover: RoverStatus = {
    deviceId: 'ESP32-LRD-ROVER-01',
    connectionStatus: 'CONNECTED',
    connectionMode: 'SIMULATED_DEMO',
    dataMode: 'SIMULATED',
    latestDistanceCm: 42.5,
    measurementUnit: 'cm',
    movementState: 'IDLE',
    lastEvent: 'Initial tabletop calibration check completed',
    lastStopReason: null,
    eventTimestamp: now,
    freshnessSeconds: 0,
    sensorQuality: 'NOMINAL',
    firmwareVersion: 'ESP32-SAFE-FW-1.2.0',
    obstacleThresholdCm: 18,
    batteryVoltage: 7.42,
    events: [
      {
        id: 'rov-evt-1',
        deviceId: 'ESP32-LRD-ROVER-01',
        eventType: 'CONNECTION',
        receivedTimestamp: now,
        distanceCm: 42.5,
        unit: 'cm',
        movementState: 'IDLE',
        stopReason: null,
        connectionMode: 'SIMULATED_DEMO',
        dataMode: 'SIMULATED',
        dataQuality: 'VALID',
      },
    ],
    snapshots: [
      {
        id: 'snap-ref-01',
        timestamp: now,
        imageUrl: '/src/assets/images/tabletop_rover_demo_1795814301822.jpg',
        mode: 'SAMPLE',
        note: 'Reference overhead bench capture — HC-SR04 facing ROCK 1 obstacle zone',
      },
    ],
  };

  const scenarios: MissionScenario[] = [
    {
      id: 'scen-multi-review',
      name: 'Multi-Module Evidence Review (Baseline)',
      missionIdentifier: 'LRD-ARTEMIS-EDU-01',
      description:
        'Standard educational baseline combining live NOAA GOES X-ray telemetry, curated South Pole Shackleton sample terrain, historical LRO conjunction archive, and tabletop rover readiness.',
      dataModes: {
        terrain: 'SAMPLE',
        solar: 'LIVE',
        orbital: 'HISTORICAL',
        rover: 'SIMULATED',
      },
      workspaceStatus: 'REVIEW REQUIRED',
      statusReason:
        'Shackleton Crater cells A3, B1, C2 are flagged REVIEW REQUIRED and cells B3/B4/C3 are occluded by permanent shadow (UNKNOWN). Live solar flux and historical orbital context are available.',
      inputEvidence: [
        'Shackleton Crater Rim Sector S-04 (SAMPLE LROC reference)',
        'NOAA SWPC GOES Primary X-Ray Flux (LIVE when reachable)',
        'LRO / Chandrayaan-2 2021 Conjunction Record (HISTORICAL)',
        'ESP32 Tabletop Rover Firmware Safe-Stop State (SIMULATED)',
      ],
      expectedBehavior:
        'Platform separates each domain with explicit truth badges and prohibits combining heterogeneous indices into a single synthetic risk score.',
      reviewQuestions: [
        'Which terrain cells cannot be optically verified due to permanent shadow?',
        'How does the current GOES X-ray flux compare against M-class thresholds?',
        'Why is the 2021 LRO conjunction record labeled HISTORICAL rather than LIVE?',
      ],
      observedResults:
        'All three intelligence modules display independent evidence cards, timestamps, and limitations.',
      limitations:
        'Educational prototype; Shackleton plate lacks calibrated elevation DEM.',
    },
    {
      id: 'scen-terrain-obstacle',
      name: 'Terrain Obstacle & Rover Safe-Stop Demo',
      missionIdentifier: 'LRD-ROVER-OBS-02',
      description:
        'Demonstrates how a tabletop HC-SR04 ultrasonic obstacle detection (<18 cm) triggers a firmware-enforced STOP aligned with annotated terrain hazard cells.',
      dataModes: {
        terrain: 'SAMPLE',
        solar: 'LIVE',
        orbital: 'HISTORICAL',
        rover: 'SIMULATED',
      },
      workspaceStatus: 'REVIEW REQUIRED',
      statusReason:
        'Obstacle annotated in terrain cell F7 and firmware stop verification active on tabletop rover.',
      inputEvidence: [
        'Tabletop Lunar Simulation Mat (F7 Rock Obstacle)',
        'HC-SR04 Ultrasonic Sensor Stream (<18 cm threshold)',
      ],
      expectedBehavior:
        'Rover firmware halts forward drive automatically on obstacle proximity; dashboard cannot override firmware stop.',
      reviewQuestions: [
        'What physical threshold triggers the ESP32 obstacle-stop behavior?',
        'Why is LUNA AI barred from issuing direct motor movement commands?',
      ],
      observedResults:
        'Obstacle stop event logged with timestamp, distance reading, and non-overridable stop reason.',
      limitations: 'Tabletop foam obstacle testbed does not model lunar regolith traction or dust.',
    },
    {
      id: 'scen-solar-historical',
      name: 'Solar Historical X-Class Event Review',
      missionIdentifier: 'LRD-SOLAR-X15-03',
      description:
        'Reviews historical solar X-ray flare peaks (e.g., X1.5 / M5.2 archive events) and radiation-environment interpretation without claiming flare prediction.',
      dataModes: {
        terrain: 'SAMPLE',
        solar: 'HISTORICAL',
        orbital: 'HISTORICAL',
        rover: 'DISCONNECTED' as unknown as 'SIMULATED',
      },
      workspaceStatus: 'HISTORICAL INFORMATION',
      statusReason:
        'Focuses on archival NOAA GOES X-ray flare benchmarks for educational space-weather interpretation.',
      inputEvidence: ['NOAA GOES Historical Flare Archive (X1.5, M5.2, C8.4)', 'SWPC Flare Scale Specification'],
      expectedBehavior:
        'Explains logarithmic A/B/C/M/X scale accurately and distinguishes past peak observations from forecasting.',
      reviewQuestions: [
        'What flux threshold in W/m² defines an X-class solar flare?',
        'Why do GOES 0.1–0.8 nm charts not automatically predict future flares?',
      ],
      observedResults: 'Charts and RAG documents clearly distinguish historical peaks from predictive models.',
      limitations: 'No operational solar particle or CME arrival forecasting model is active.',
    },
    {
      id: 'scen-orbital-conjunction',
      name: 'Historical Orbital Conjunction Review',
      missionIdentifier: 'LRD-ORB-CARA-04',
      description:
        'Examines NASA CARA / ISRO-NASA historical conjunction records including LRO/Chandrayaan-2 (2021) and Iridium 33/Cosmos 2251 (2009).',
      dataModes: {
        terrain: 'SAMPLE',
        solar: 'LIVE',
        orbital: 'HISTORICAL',
        rover: 'SIMULATED',
      },
      workspaceStatus: 'HISTORICAL INFORMATION',
      statusReason:
        'Orbital module presents archival conjunction timelines with explicit missing-field disclosures.',
      inputEvidence: ['CDM-HIST-LUNAR-2021-1020', 'CDM-HIST-LEO-2009-0210', 'NASA CARA Documentation'],
      expectedBehavior:
        'Displays unavailable covariance fields transparently and states that conjunction records are not collision proof.',
      reviewQuestions: [
        'Which parameters are unavailable in the public LRO/Chandrayaan-2 summary?',
        'What distinguishes NRHO cislunar screening from LEO debris screening?',
      ],
      observedResults: 'Timeline and 3D orbital shell view render with explicit HISTORICAL provenance.',
      limitations: 'Propagated real-time ephemerides are not fabricated.',
    },
    {
      id: 'scen-missing-data',
      name: 'Missing & Occluded Data Scenario',
      missionIdentifier: 'LRD-DEGRADED-05',
      description:
        'Evaluates system behavior when optical imagery enters Permanently Shadowed Regions (UNKNOWN) or hardware telemetry is unavailable.',
      dataModes: {
        terrain: 'SAMPLE',
        solar: 'LIVE',
        orbital: 'HISTORICAL',
        rover: 'SIMULATED',
      },
      workspaceStatus: 'DATA UNAVAILABLE',
      statusReason:
        'Demonstrates strict adherence to displaying UNKNOWN rather than interpolating or fabricating missing sensor values.',
      inputEvidence: ['Shackleton PSR cells B3, B4, C3 (UNKNOWN)', 'Sentinel-1A sub-catalog untracked debris'],
      expectedBehavior:
        'LUNA AI explicitly discloses insufficient evidence and surfaces missing fields in reports.',
      reviewQuestions: [
        'How does Lunar Risk Desk represent missing ultrasonic or optical measurements?',
        'What alternative sensors are required inside Permanently Shadowed Regions?',
      ],
      observedResults: 'Zero silent interpolation; UNKNOWN states visible across tables and reports.',
      limitations: 'Optical survey plates cannot penetrate PSR shadows.',
    },
    {
      id: 'scen-conflicting-evidence',
      name: 'Conflicting / Multi-Source Evidence Review',
      missionIdentifier: 'LRD-CONFLICT-06',
      description:
        'Compares smooth equatorial mare terrain (Mare Tranquillitatis) vs. rugged South Pole crater rim (Shackleton) under different illumination angles.',
      dataModes: {
        terrain: 'SAMPLE',
        solar: 'LIVE',
        orbital: 'HISTORICAL',
        rover: 'SIMULATED',
      },
      workspaceStatus: 'PRELIMINARY ANALYSIS',
      statusReason:
        'Illumination angle differences (11.4° vs 88.6°) alter shadow appearance and heuristic flags.',
      inputEvidence: ['Shackleton Sector S-04 (88.6° incidence)', 'Mare Tranquillitatis LTO-60B (11.4° incidence)'],
      expectedBehavior:
        'Highlights why heuristic shadow thresholds behave differently across solar incidence regimes.',
      reviewQuestions: [
        'Why do grazing solar angles near the South Pole create false-positive obstacle shadows?',
      ],
      observedResults: 'Side-by-side terrain comparison exposes illumination bias.',
      limitations: 'Heuristic rule version LRD-TERRAIN-R1.4 is uncalibrated.',
    },
    {
      id: 'scen-rover-comm-loss',
      name: 'Rover Communication-Loss Safe-Stop',
      missionIdentifier: 'LRD-COMM-LOSS-07',
      description:
        'Demonstrates firmware heartbeat timeout safe-stop when dashboard-to-ESP32 telemetry link drops.',
      dataModes: {
        terrain: 'SAMPLE',
        solar: 'LIVE',
        orbital: 'HISTORICAL',
        rover: 'SIMULATED',
      },
      workspaceStatus: 'REVIEW REQUIRED',
      statusReason:
        'Simulates communication heartbeat timeout triggering automatic firmware STOPPED state and alert generation.',
      inputEvidence: ['ESP32 Heartbeat Watchdog (>2000 ms timeout)', 'Mission Alert Center telemetry warning'],
      expectedBehavior:
        'Rover transitions to DISCONNECTED / STOPPED with stopReason="HEARTBEAT_TIMEOUT" and raises an alert.',
      reviewQuestions: [
        'What happens if Wi-Fi or USB serial drops while the rover is in MOVING state?',
      ],
      observedResults: 'Safe-stop verified; manual reconnect required before new motion commands.',
      limitations: 'Demonstrated in tabletop environment.',
    },
  ];

  const seedDocs: Array<{
    id: string;
    title: string;
    source: string;
    version: string;
    license: string;
    section: string;
    content: string;
  }> = [
    {
      id: 'doc-nasa-lroc',
      title: 'NASA LROC Lunar South Pole Terrain Mapping & Shadow Analysis Guide',
      source: 'NASA Lunar Reconnaissance Orbiter Camera (LROC) Reference',
      version: 'v2.4-EDU',
      license: 'Public Domain (U.S. Government / NASA)',
      section: '1. Illumination & Permanently Shadowed Regions',
      content:
        'At the lunar south pole near Shackleton Crater (89.5°S), solar elevation angles remain near the horizon (0° to 3°), producing extreme shadow lengths. Permanently Shadowed Regions (PSRs) inside deep craters receive zero direct sunlight and cannot be characterized by passive optical nadir cameras. In Lunar Risk Desk, optical pixels below 5% digital-number reflectance are marked UNKNOWN rather than CLEAR. Reliable hazard assessment requires combining LROC Narrow Angle Camera (NAC) imagery with Lunar Orbiter Laser Altimeter (LOLA) digital elevation models and thermal/radar datasets. Heuristic shadow-ratio flags are uncalibrated review indicators and never replace certified hazard-detection lidar.',
    },
    {
      id: 'doc-noaa-goes',
      title: 'NOAA SWPC GOES X-Ray Flux Classification & Measurement Specification',
      source: 'NOAA Space Weather Prediction Center (SWPC)',
      version: 'GOES-R Series Spec',
      license: 'Public Domain (NOAA / U.S. Government)',
      section: '2. X-Ray Flux Channels & Logarithmic Flare Scale',
      content:
        'The NOAA GOES Extreme Ultraviolet and X-ray Irradiance Sensors (EXIS) measure solar X-ray flux in Watts per square meter (W/m²) across two primary channels: the long-wavelength 0.1–0.8 nm channel (used for flare classification) and the short-wavelength 0.05–0.4 nm channel. Solar flares are classified logarithmically by peak 0.1–0.8 nm flux: A-class (< 10^-7 W/m²), B-class (10^-7 to 10^-6 W/m²), C-class (10^-6 to 10^-5 W/m²), M-class (10^-5 to 10^-4 W/m²), and X-class (>= 10^-4 W/m²). Each letter class represents a tenfold increase in peak X-ray flux. Observing an elevated flux reading describes current or historical solar irradiance and does NOT automatically predict an imminent flare or coronal mass ejection impact.',
    },
    {
      id: 'doc-nasa-cara',
      title: 'NASA Conjunction Assessment Risk Analysis (CARA) & Cislunar Screening',
      source: 'NASA CARA Educational Documentation',
      version: 'Rev 2024.1',
      license: 'Public Domain (NASA)',
      section: '3. Conjunction Screening & Uncertainty Covariance',
      content:
        'Conjunction Assessment Risk Analysis (CARA) evaluates the probability and miss distance of close approaches between active spacecraft and cataloged orbital objects. A Conjunction Data Message (CDM) documents Time of Closest Approach (TCA), miss distance, relative velocity, and state covariance ellipsoids. Crucially, a conjunction record is NOT proof that a collision occurred; most high-interest conjunctions resolve safely or result in a small collision avoidance maneuver (CAM), as demonstrated by the October 2021 Chandrayaan-2 / LRO coordination. Sub-catalog millimeter debris, such as the 2016 Sentinel-1A solar array impact, falls below ground radar tracking thresholds and represents irreducible environmental uncertainty.',
    },
    {
      id: 'doc-esp32-rover',
      title: 'Tabletop ESP32 Rover Safety Protocol & Firmware Architecture',
      source: 'Lunar Risk Desk Hardware Engineering Note',
      version: 'FW-1.2.0',
      license: 'MIT Educational Hardware License',
      section: '4. Firmware Safe-Stop & Command Boundaries',
      content:
        'The Lunar Risk Desk tabletop demonstrator uses an ESP32 microcontroller, a 2WD chassis, a dual H-bridge motor driver (L298N), an HC-SR04 ultrasonic distance sensor, and an overhead webcam. The rover is strictly an educational tabletop analog, not a flight lunar rover. Two non-overridable firmware safety invariants are enforced on the ESP32: (1) Obstacle-Stop Invariant — if HC-SR04 distance drops below 18 cm, the firmware immediately cuts PWM motor drive and enters OBSTACLE DETECTED / STOPPED state; (2) Heartbeat Watchdog — if no valid heartbeat or command frame is received within 2000 ms during motion, the firmware enters STOPPED state with stopReason HEARTBEAT_TIMEOUT. The dashboard validates only FORWARD, LEFT, RIGHT, STOP, and STATUS commands, and LUNA AI is strictly prohibited from issuing motor control commands.',
    },
    {
      id: 'doc-provenance-charter',
      title: 'Lunar Risk Desk Scientific Provenance & Truth Labeling Charter',
      source: 'Lunar Risk Desk Architecture Specification',
      version: 'v1.0',
      license: 'Apache-2.0',
      section: '5. Mandatory Truth Labels & Evidence Separation',
      content:
        'Lunar Risk Desk enforces five immutable truth labels across all modules: LIVE (genuinely fetched from NOAA SWPC or measured by connected hardware during the current session), SAMPLE (curated illustrative reference plates such as LROC Shackleton S-04), HISTORICAL (archived past events such as Iridium 33 / Cosmos 2251 or LRO / Chandrayaan-2), SIMULATED (generated specifically inside the Scenario Simulator or Demo Rover Mode), and PRELIMINARY (experimental or unvalidated model outputs). Terrain, Solar, and Orbital modules remain scientifically independent and are never collapsed into an arbitrary single combined mission risk percentage.',
    },
  ];

  const documents: KnowledgeDocument[] = seedDocs.map((d) => ({
    id: d.id,
    title: d.title,
    source: d.source,
    version: d.version,
    license: d.license,
    uploadedAt: now,
    mimeType: 'text/markdown',
    chunkCount: 1,
    embeddingStatus: 'LEXICAL_FALLBACK',
    wordCount: d.content.split(/\s+/).length,
    summary: d.content.slice(0, 180) + '...',
  }));

  const chunks: DocumentChunkRecord[] = seedDocs.map((d, idx) => ({
    chunkId: `${d.id}-c1`,
    documentId: d.id,
    documentTitle: d.title,
    source: d.source,
    version: d.version,
    page: idx + 1,
    section: d.section,
    text: d.content,
    embedding: null,
  }));

  const provenance: ProvenanceRecord[] = [
    {
      id: 'prov-terrain-shackleton',
      module: 'terrain',
      target: 'Shackleton Crater Rim Sector S-04',
      dataMode: 'SAMPLE',
      status: 'REVIEW REQUIRED',
      sourceName: 'Lunar Risk Desk Curated LROC Reference Plate',
      sourceIdentifier: 'LRD-LROC-SHACKLETON-S04',
      sourceTimestamp: '2025-09-14T08:42:00Z',
      retrievalTimestamp: now,
      generationTimestamp: now,
      measurementUnits: 'meters/pixel (1.5 m/px), degrees',
      qualityFlags: ['NO_CALIBRATED_DEM', 'PSR_SHADOW_OCCLUSION'],
      modelOrRuleVersion: 'LRD-TERRAIN-R1.4',
      evidenceReferences: ['doc-nasa-lroc', 'sh-b3', 'sh-a4'],
      limitations: 'Curated SAMPLE plate without calibrated elevation DEM.',
      missingFields: ['LOLA elevation profile', 'Calibrated ML confidence'],
    },
    {
      id: 'prov-orbital-lro',
      module: 'orbital',
      target: 'LRO / Chandrayaan-2 Historical Conjunction',
      dataMode: 'HISTORICAL',
      status: 'HISTORICAL ARCHIVE VERIFIED',
      sourceName: 'ISRO / NASA Historical Mission Operations Public Release',
      sourceIdentifier: 'CDM-HIST-LUNAR-2021-1020',
      sourceTimestamp: '2021-10-20T05:45:00Z',
      retrievalTimestamp: now,
      generationTimestamp: now,
      measurementUnits: 'meters, km/s',
      qualityFlags: ['HISTORICAL_ONLY', 'COVARIANCE_UNAVAILABLE'],
      modelOrRuleVersion: 'CARA-ARCHIVE-1.0',
      evidenceReferences: ['doc-nasa-cara', 'orb-lro-ch2-2021'],
      limitations: 'Historical record only; full 6x6 covariance matrix not publicly released.',
      missingFields: ['6x6 state covariance matrix'],
    },
    {
      id: 'prov-rover-esp32',
      module: 'rover',
      target: 'ESP32-LRD-ROVER-01',
      dataMode: 'SIMULATED',
      status: 'CONNECTED (DEMO MODE)',
      sourceName: 'Tabletop Rover Telemetry Bridge',
      sourceIdentifier: 'ESP32-LRD-ROVER-01',
      sourceTimestamp: now,
      retrievalTimestamp: now,
      generationTimestamp: now,
      measurementUnits: 'cm, Volts',
      qualityFlags: ['SIMULATED_DEMO_BRIDGE'],
      modelOrRuleVersion: 'ESP32-SAFE-FW-1.2.0',
      evidenceReferences: ['doc-esp32-rover'],
      limitations: 'Educational tabletop simulator unless physical ESP32 serial/Wi-Fi telemetry is connected.',
      missingFields: [],
    },
  ];

  const alerts: MissionAlert[] = [
    {
      id: 'alt-1',
      severity: 'WARNING',
      sourceModule: 'Lunar Terrain Intelligence',
      timestamp: now,
      title: 'Shackleton PSR Shadow Occlusion in Cells B3, B4, C3',
      description: 'Optical reflectance below threshold inside Shackleton Crater interior. Cells labeled UNKNOWN.',
      relatedEvidenceId: 'sh-b3',
      acknowledged: false,
      suggestedInvestigation: 'Inspect Terrain Evidence Drawer for B3 and cross-check NASA LROC shadow limitations in Knowledge Base.',
    },
    {
      id: 'alt-2',
      severity: 'INFO',
      sourceModule: 'Orbital Event Intelligence',
      timestamp: now,
      title: 'Historical Conjunction Archive Loaded (4 Records)',
      description: 'LRO/Chandrayaan-2 (2021) and CAPSTONE/LRO (2023) historical records verified with explicit HISTORICAL provenance.',
      relatedEvidenceId: 'orb-lro-ch2-2021',
      acknowledged: false,
      suggestedInvestigation: 'Review unavailable covariance fields before citing separation metrics.',
    },
    {
      id: 'alt-3',
      severity: 'INFO',
      sourceModule: 'Tabletop Rover',
      timestamp: now,
      title: 'Tabletop Rover Operating in Simulated Demo Bridge Mode',
      description: 'Physical USB serial / Wi-Fi ESP32 telemetry not yet attached; demo mode preserves firmware obstacle-stop (<18 cm).',
      relatedEvidenceId: 'prov-rover-esp32',
      acknowledged: false,
      suggestedInvestigation: 'Connect an ESP32 via Web Serial or POST /api/v1/rover/telemetry for live hardware readings.',
    },
  ];

  const activities: ActivityEvent[] = [
    {
      id: 'act-1',
      timestamp: now,
      module: 'System',
      source: 'Lunar Risk Desk Core',
      summary: 'Initialized mission workspace LRD-ARTEMIS-EDU-01 with 5 RAG reference documents.',
      dataMode: 'SAMPLE',
    },
    {
      id: 'act-2',
      timestamp: now,
      module: 'Orbital Intelligence',
      source: 'NASA CARA / ISRO Archive',
      summary: 'Loaded 4 historical conjunction records including LRO/Chandrayaan-2 (2021).',
      dataMode: 'HISTORICAL',
    },
    {
      id: 'act-3',
      timestamp: now,
      module: 'Rover Operations',
      source: 'ESP32 Firmware Bridge',
      summary: 'Initialized ESP32-LRD-ROVER-01 in SIMULATED_DEMO mode (18 cm obstacle threshold).',
      dataMode: 'SIMULATED',
    },
  ];

  return {
    activeMissionId: 'LRD-ARTEMIS-EDU-01',
    activeScenarioId: 'scen-multi-review',
    terrainPlates,
    orbitalEvents,
    rover,
    documents,
    chunks,
    conversations: [
      {
        id: 'conv-welcome',
        title: 'Mission Evidence & Provenance Briefing',
        model: 'gemini-4-hydrogen',
        createdAt: now,
        updatedAt: now,
        messages: [
          {
            id: 'msg-init-1',
            role: 'assistant',
            content:
              'LUNA AI is ready. I operate strictly on verified Knowledge Base passages and live structured telemetry from the Lunar Terrain, NOAA GOES Solar, Historical Orbital Conjunction, and Tabletop Rover modules.\n\n**Provenance Notice:** Separate scientific evidence domains are never merged into a single synthetic risk score. Ask me to explain any terrain review flag, interpret current NOAA X-ray flux, review historical conjunction uncertainties, or draft a traceable mission brief.',
            timestamp: now,
            model: 'gemini-4-hydrogen',
            citations: [],
            evidenceRefs: ['doc-provenance-charter'],
            limitations: 'Advisory research assistant; not certified flight navigation software.',
          },
        ],
      },
    ],
    reports: [],
    alerts,
    provenance,
    scenarios,
    activities,
    auditLogs: [
      {
        id: 'aud-1',
        timestamp: now,
        action: 'WORKSPACE_INIT',
        module: 'Core',
        detail: 'Initialized Lunar Risk Desk store with strict provenance schema.',
        actor: 'system',
      },
    ],
    sourceHealthOverrides: {},
  };
}

let cachedStore: LunarStoreData | null = null;

export function getStore(): LunarStoreData {
  if (cachedStore) return cachedStore;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      cachedStore = JSON.parse(raw) as LunarStoreData;
      return cachedStore;
    }
  } catch (err) {
    console.error('Failed to load lunar_store.json, creating fresh store:', err);
  }
  cachedStore = createInitialData();
  saveStore();
  return cachedStore;
}

export function saveStore(): void {
  if (!cachedStore) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(cachedStore, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist lunar_store.json:', err);
  }
}

export function addActivity(module: string, source: string, summary: string, dataMode: ActivityEvent['dataMode']): void {
  const store = getStore();
  store.activities.unshift({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    module,
    source,
    summary,
    dataMode,
  });
  if (store.activities.length > 60) {
    store.activities = store.activities.slice(0, 60);
  }
  saveStore();
}

export function addAuditLog(action: string, module: string, detail: string, actor = 'operator'): void {
  const store = getStore();
  store.auditLogs.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    action,
    module,
    detail,
    actor,
  });
  if (store.auditLogs.length > 100) {
    store.auditLogs = store.auditLogs.slice(0, 100);
  }
  saveStore();
}
