# Lunar AI — Lunar Risk Desk

**One workspace. Separate scientific evidence. Traceable information. Explainable results. Visible uncertainty.**

Lunar AI (**Lunar Risk Desk**) is a full-stack aerospace mission intelligence, space-weather telemetry, and educational robotics review platform. It is engineered around strict scientific provenance: terrain imagery, live solar X-ray telemetry, historical orbital conjunction records, and physical tabletop rover hardware remain **scientifically independent** rather than collapsed into a synthetic risk score, and every metric carries an explicit truth mode (`LIVE`, `SAMPLE`, `HISTORICAL`, `SIMULATED`, or `PRELIMINARY`).

---

## Core Capabilities

### 1. SW-1 · Lunar Terrain Intelligence & Analog Network
- **Interactive Survey Plate Viewer**: Zoom, pan, toggle inspectable sector grids (`A1`–`C4`), inspect cell-level evidence drawers, place custom operator markers, compare two survey plates side by side, and upload custom survey imagery.
- **Explicit Shadow Uncertainty**: Permanently Shadowed Regions (PSRs) and low-albedo pixels are marked `UNKNOWN` rather than extrapolated.
- **3D Crater Relief & Analog Ground Map**: Interactive Three.js 3D terrain relief viewer and a Google Maps Platform geospatial map of terrestrial lunar analog testbeds and NASA Deep Space Network (DSN) stations.

### 2. SW-2 · Solar Activity Intelligence (NOAA SWPC)
- **Live GOES X-Ray Flux**: Streams primary GOES `0.1–0.8 nm` (long) and `0.05–0.4 nm` (short) solar X-ray irradiance from the NOAA Space Weather Prediction Center (`services.swpc.noaa.gov`).
- **Logarithmic Flare Classification & Quality Validation**: `1h`, `6h`, `12h`, `24h`, `3d`, and `7d` time windows with A/B/C/M/X reference thresholds, freshness indicators, CSV export, and automatic `HISTORICAL` archive fallback when offline.
- **Isolated Research Panel**: Experimental spectral hardness ratios are quarantined under a `PRELIMINARY` badge and never presented as flare forecasts.

### 3. SW-5 · Orbital Event & Conjunction Intelligence
- **Historical Case Archive**: Searchable conjunction archive including *LRO / Chandrayaan-2 (2021)*, *CAPSTONE / LRO (2023)*, *Iridium 33 / Cosmos 2251 (2009)*, and *Sentinel-1A Sub-Catalog Particle Impact (2016)*.
- **Transparent Missing Fields**: Explicitly surfaces unavailable parameters (such as 6×6 state covariance matrices) alongside event timelines, JSON export, and a Three.js 3D Lunar Globe & Orbital Shell visualizer.

### 4. Tabletop ESP32 Rover Operations
- **Hardware-Safe Control Bridge**: Supports Web Serial (`115200` baud), Wi-Fi telemetry ingestion (`POST /api/v1/rover/telemetry`), and an interactive `SIMULATED_DEMO` bridge.
- **Non-Overridable Firmware Invariants**: Enforces `<18 cm` HC-SR04 ultrasonic obstacle-stop and communication heartbeat safe-stop (`STOPPED`), prominent emergency `STOP`, and bars AI chat models from issuing motor commands.
- **Overhead Webcam & 3D Digital Twin**: Live browser webcam stream with snapshot capture, CSV telemetry export, and a real-time Three.js 3D ESP32 rover twin.

### 5. LUNA AI, Hybrid RAG & Multimodal Studio
- **Grounded Streaming Assistant**: Server-side Gemini streaming SSE workspace grounded in live module telemetry and a hybrid **Gemini Embeddings + BM25** Knowledge Base.
- **Knowledge Base & Google Drive Integration**: Ingest `.txt`, `.md`, `.csv`, `.json`, and `.pdf` documents or browse/import files from Google Drive with chunk-level citation inspection.
- **Multimodal Media Lab**: Voice query dictation, image and video inspection, synthetic mission illustration generation, and text-to-video visualization clips (explicitly badged `SIMULATED` / `PRELIMINARY`).

### 6. Evidence Explorer, Scenario Simulator & Reports
- **Evidence Lineage Graph**: Interactive provenance graph tracing sources, documents, AI syntheses, and reports.
- **7 Educational Scenarios**: Side-by-side comparison mode covering baseline review, obstacle safe-stop, solar X-class peaks, orbital conjunctions, shadow occlusion, illumination bias, and communication loss.
- **Mission Report Generator**: Export traceable mission briefs as **PDF**, **CSV**, **JSON**, or save directly to Google Drive.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Three.js, Recharts, `@vis.gl/react-google-maps`, `lucide-react`, `jspdf`, `react-markdown`
- **Backend**: Node.js, Express, `tsx`, server-side `@google/genai` SDK, persistent JSON workspace store (`data/lunar_store.json`)
- **Cloud & Auth**: Firebase Authentication (Google Sign-In), Firestore, Google Drive REST API v3

---

## Local Development

### Prerequisites
- Node.js `>= 20`
- npm `>= 10`

### Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and populate the required keys:
   ```bash
   cp .env.example .env
   ```
   - `GEMINI_API_KEY` — Server-side API key for LUNA AI, embeddings, transcription, and multimodal features.
   - `VITE_GOOGLE_MAPS_API_KEY` — Client-side key for the Analog Testbed & DSN Ground Network map.

3. **Run the development server**
   ```bash
   npm run dev
   ```
   The Express server + Vite middleware runs at `http://localhost:3000`.

4. **Type-check & build for production**
   ```bash
   npm run lint
   npm run build
   npm start
   ```

---

## ESP32 Wi-Fi Telemetry Bridge Contract

Physical ESP32 hardware on the same network can post sensor frames directly to `/api/v1/rover/telemetry`:

```json
POST /api/v1/rover/telemetry
Content-Type: application/json

{
  "deviceId": "ESP32-LRD-ROVER-01",
  "distanceCm": 24.6,
  "movementState": "IDLE",
  "connectionMode": "WIFI_BRIDGE",
  "batteryVoltage": 7.42
}
```

---

## Scientific & Educational Disclaimer

Lunar Risk Desk is an educational and research-review prototype. Sample lunar terrain plates, historical conjunction summaries, simulated scenarios, and tabletop ESP32 rover telemetry are **not** certified for spacecraft navigation, landing hazard avoidance, or operational spaceflight decision-making.
