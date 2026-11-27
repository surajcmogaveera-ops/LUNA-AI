import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Cpu,
  Download,
  OctagonAlert,
  Plug,
  Radio,
  Unplug,
  Video,
  VideoOff,
} from 'lucide-react';
import type { RoverStatus } from '../../types/mission.ts';
import { TruthBadge } from '../common/TruthBadge.tsx';
import { ErrorBoundary } from '../common/ErrorBoundary.tsx';
import { Lunar3DViewport } from '../three/Lunar3DViewport.tsx';

interface RoverOperationsViewProps {
  rover: RoverStatus;
  onRoverUpdated: (rover: RoverStatus) => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

export function RoverOperationsView({ rover, onRoverUpdated, onNotify }: RoverOperationsViewProps) {
  const [sending, setSending] = useState(false);
  const [webcamActive, setWebcamActive] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const [rightPanelMode, setRightPanelMode] = useState<'camera' | '3d-twin'>('camera');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const sendCommand = async (command: 'FORWARD' | 'LEFT' | 'RIGHT' | 'STOP' | 'STATUS') => {
    setSending(true);
    try {
      const res = await fetch('/api/v1/rover/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Command failed');
      onRoverUpdated(data as RoverStatus);
      onNotify(`Rover command ${command} -> ${data.movementState}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Rover command error', 'error');
    } finally {
      setSending(false);
    }
  };

  const toggleConnection = async (connected: boolean, mode: RoverStatus['connectionMode']) => {
    try {
      const res = await fetch('/api/v1/rover/connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connected, mode }),
      });
      const data = (await res.json()) as RoverStatus;
      onRoverUpdated(data);
      onNotify(connected ? `Connected in ${mode} mode` : 'Rover link disconnected (Safe-Stop active)');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Connection update failed', 'error');
    }
  };

  const connectWebSerial = async () => {
    const nav = navigator as Navigator & {
      serial?: { requestPort: () => Promise<{ open: (opts: { baudRate: number }) => Promise<void>; readable: ReadableStream<Uint8Array> | null }> };
    };
    if (!nav.serial) {
      onNotify('Web Serial API requires Chrome/Edge over HTTPS or localhost. Use Wi-Fi HTTP bridge or Demo Simulator.', 'error');
      return;
    }
    try {
      const port = await nav.serial.requestPort();
      await port.open({ baudRate: 115200 });
      await toggleConnection(true, 'USB_SERIAL');
      onNotify('ESP32 USB Serial port opened at 115200 baud.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'USB Serial connection cancelled', 'error');
    }
  };

  const startWebcam = async () => {
    setWebcamError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      setWebcamActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setWebcamError(err instanceof Error ? err.message : 'Camera permission denied or unavailable.');
    }
  };

  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setWebcamActive(false);
  };

  const captureSnapshot = async () => {
    let imageUrl = '/src/assets/images/tabletop_rover_demo_1795814301822.jpg';
    let mode: 'LIVE' | 'SAMPLE' = 'SAMPLE';
    if (webcamActive && videoRef.current && videoRef.current.videoWidth > 0) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        imageUrl = canvas.toDataURL('image/jpeg', 0.82);
        mode = 'LIVE';
      }
    }
    try {
      const res = await fetch('/api/v1/rover/snapshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl,
          mode,
          note: `Captured during state ${rover.movementState} (${rover.latestDistanceCm ?? 'UNKNOWN'} cm)`,
        }),
      });
      if (!res.ok) throw new Error('Snapshot save failed');
      const data = (await res.json()) as { rover: RoverStatus };
      onRoverUpdated(data.rover);
      onNotify(`Saved ${mode} camera snapshot.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Snapshot failed', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Cpu className="h-4 w-4 text-emerald-500" />
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Tabletop Rover Operations ({rover.deviceId})
            </h1>
            <TruthBadge mode={rover.dataMode} compact />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            ESP32 + 2WD + L298N + HC-SR04 educational hardware demonstrator. Firmware enforces &lt;{rover.obstacleThresholdCm} cm obstacle stop & heartbeat safe-stop. LUNA AI cannot issue motor commands.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={connectWebSerial}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Plug className="h-3.5 w-3.5" />
            USB Serial
          </button>
          <button
            type="button"
            onClick={() => toggleConnection(true, 'SIMULATED_DEMO')}
            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium ${
              rover.connectionMode === 'SIMULATED_DEMO' && rover.connectionStatus === 'CONNECTED'
                ? 'border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                : 'border-slate-300 dark:border-slate-700'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            Demo Bridge
          </button>
          <button
            type="button"
            onClick={() => toggleConnection(false, 'OFFLINE')}
            className="inline-flex items-center gap-1.5 rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300"
          >
            <Unplug className="h-3.5 w-3.5" />
            Simulate Link Drop
          </button>
          <a
            href="/api/v1/rover/export.csv"
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            CSV Log
          </a>
        </div>
      </div>

      {/* Telemetry & Controls + Camera / 3D Twin */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Control Pad & Telemetry */}
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-3">
              <div className="text-[11px] text-slate-500">HC-SR04 Distance</div>
              <div
                className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                  rover.latestDistanceCm !== null && rover.latestDistanceCm < rover.obstacleThresholdCm
                    ? 'text-rose-500'
                    : 'text-sky-700 dark:text-cyan-400'
                }`}
              >
                {rover.latestDistanceCm !== null ? `${rover.latestDistanceCm} cm` : 'UNKNOWN'}
              </div>
            </div>
            <div className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-3">
              <div className="text-[11px] text-slate-500">Movement State</div>
              <div className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">{rover.movementState}</div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-500">{rover.connectionMode}</div>
            </div>
          </div>

          {/* Emergency Stop */}
          <button
            type="button"
            disabled={sending || rover.connectionStatus === 'DISCONNECTED'}
            onClick={() => sendCommand('STOP')}
            className="w-full flex items-center justify-center gap-2 rounded border border-rose-600 bg-rose-600 py-3 font-mono text-sm font-bold uppercase tracking-wider text-white hover:bg-rose-700 disabled:opacity-50"
          >
            <OctagonAlert className="h-5 w-5" />
            EMERGENCY STOP
          </button>

          {/* Directional D-Pad */}
          <div className="grid grid-cols-3 gap-2 max-w-[230px] mx-auto pt-1">
            <div />
            <button
              type="button"
              disabled={sending || rover.connectionStatus === 'DISCONNECTED'}
              onClick={() => sendCommand('FORWARD')}
              className="flex flex-col items-center justify-center rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] py-2.5 text-xs font-mono hover:border-cyan-400 disabled:opacity-40"
            >
              <ArrowUp className="h-4 w-4" />
              FWD
            </button>
            <div />
            <button
              type="button"
              disabled={sending || rover.connectionStatus === 'DISCONNECTED'}
              onClick={() => sendCommand('LEFT')}
              className="flex flex-col items-center justify-center rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] py-2.5 text-xs font-mono hover:border-cyan-400 disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" />
              LEFT
            </button>
            <button
              type="button"
              disabled={sending || rover.connectionStatus === 'DISCONNECTED'}
              onClick={() => sendCommand('STATUS')}
              className="flex flex-col items-center justify-center rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] py-2.5 text-[11px] font-mono hover:border-cyan-400 disabled:opacity-40"
            >
              STATUS
            </button>
            <button
              type="button"
              disabled={sending || rover.connectionStatus === 'DISCONNECTED'}
              onClick={() => sendCommand('RIGHT')}
              className="flex flex-col items-center justify-center rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] py-2.5 text-xs font-mono hover:border-cyan-400 disabled:opacity-40"
            >
              <ArrowRight className="h-4 w-4" />
              RIGHT
            </button>
            <div />
            <div className="flex flex-col items-center justify-center rounded border border-slate-200 dark:border-slate-800 py-2 text-[10px] font-mono text-slate-400">
              <ArrowDown className="h-3.5 w-3.5 opacity-40" />
              LOCKED
            </div>
            <div />
          </div>

          <div className="rounded border border-slate-200 dark:border-slate-800 p-2.5 text-xs space-y-1">
            <div>
              <span className="text-slate-500">Last Event:</span> {rover.lastEvent}
            </div>
            <div>
              <span className="text-slate-500">Stop Reason:</span>{' '}
              <span className="font-mono">{rover.lastStopReason ?? 'NONE'}</span>
            </div>
            <div>
              <span className="text-slate-500">Wi-Fi Telemetry Endpoint:</span>{' '}
              <code className="text-[10px]">POST /api/v1/rover/telemetry</code>
            </div>
          </div>
        </div>

        {/* Overhead Camera Feed / 3D Digital Twin */}
        <div className="lg:col-span-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setRightPanelMode('camera')}
                className={`rounded-sm border px-2.5 py-1 text-xs font-medium ${
                  rightPanelMode === 'camera'
                    ? 'border-sky-600 bg-sky-500/15 text-sky-700 dark:border-cyan-400 dark:text-cyan-300'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                Overhead Camera Feed
              </button>
              <button
                type="button"
                onClick={() => setRightPanelMode('3d-twin')}
                className={`rounded-sm border px-2.5 py-1 text-xs font-medium ${
                  rightPanelMode === '3d-twin'
                    ? 'border-sky-600 bg-sky-500/15 text-sky-700 dark:border-cyan-400 dark:text-cyan-300'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                3D ESP32 Digital Twin
              </button>
            </div>

            {rightPanelMode === 'camera' && (
              <div className="flex items-center gap-2">
                {webcamActive ? (
                  <button
                    type="button"
                    onClick={stopWebcam}
                    className="inline-flex items-center gap-1 rounded border border-rose-500/50 px-2.5 py-1 text-xs text-rose-600 dark:text-rose-300"
                  >
                    <VideoOff className="h-3.5 w-3.5" /> Stop Webcam
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startWebcam}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs"
                  >
                    <Video className="h-3.5 w-3.5" /> Enable Browser Webcam
                  </button>
                )}
                <button
                  type="button"
                  onClick={captureSnapshot}
                  className="inline-flex items-center gap-1 rounded bg-sky-600 px-2.5 py-1 text-xs text-white hover:bg-sky-700"
                >
                  <Camera className="h-3.5 w-3.5" /> Save Snapshot
                </button>
              </div>
            )}
          </div>

          {webcamError && (
            <div className="rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              Webcam unavailable: {webcamError} — displaying reference tabletop camera capture.
            </div>
          )}

          {rightPanelMode === '3d-twin' ? (
            <ErrorBoundary fallbackTitle="3D Rover Digital Twin Fault">
              <Lunar3DViewport
                mode="rover-twin"
                roverDistanceCm={rover.latestDistanceCm}
                roverState={rover.movementState}
                heightClass="h-[370px]"
              />
            </ErrorBoundary>
          ) : (
            <div className="relative overflow-hidden rounded border border-slate-200 dark:border-slate-800 bg-slate-950">
              {webcamActive ? (
                <video ref={videoRef} autoPlay playsInline muted className="h-[370px] w-full object-cover" />
              ) : (
                <img
                  src="/src/assets/images/tabletop_rover_demo_1795814301822.jpg"
                  alt="Tabletop Rover Overhead Reference"
                  className="h-[370px] w-full object-cover"
                />
              )}
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="rounded-sm border border-slate-700 bg-slate-950/85 px-2 py-0.5 font-mono text-[10px] text-slate-200">
                  {webcamActive ? 'BROWSER WEBCAM STREAM' : 'REFERENCE TABLETOP BENCH'}
                </span>
                <TruthBadge mode={webcamActive ? 'LIVE' : 'SAMPLE'} compact />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Telemetry Event Log & Snapshot Gallery */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Rover Telemetry & Safe-Stop Audit Log
          </h2>
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {rover.events.slice(0, 15).map((ev) => (
              <div key={ev.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-semibold text-sky-700 dark:text-cyan-400">{ev.eventType}</span>{' '}
                  <span className="text-slate-700 dark:text-slate-300">· {ev.movementState}</span>
                  {ev.stopReason && <span className="ml-1 font-mono text-[11px] text-rose-500">({ev.stopReason})</span>}
                </div>
                <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {ev.distanceCm !== null ? `${ev.distanceCm} cm` : 'UNKNOWN'} · {new Date(ev.receivedTimestamp).toISOString().slice(11, 19)}Z
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Captured Tabletop Snapshots ({rover.snapshots.length})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto">
            {rover.snapshots.map((snap) => (
              <div key={snap.id} className="rounded border border-slate-200 dark:border-slate-800 overflow-hidden">
                <img src={snap.imageUrl} alt={snap.note} className="h-24 w-full object-cover" />
                <div className="p-1.5 text-[10px]">
                  <TruthBadge mode={snap.mode} compact />
                  <div className="mt-1 truncate text-slate-600 dark:text-slate-300">{snap.note}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
