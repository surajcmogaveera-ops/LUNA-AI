import type { RoverStatus, RoverTelemetryEvent } from '../../src/types/mission.ts';
import { addActivity, addAuditLog, getStore, saveStore } from './store.ts';

export const ALLOWED_ROVER_COMMANDS = ['FORWARD', 'LEFT', 'RIGHT', 'STOP', 'STATUS'] as const;
export type RoverCommand = (typeof ALLOWED_ROVER_COMMANDS)[number];

export function executeRoverCommand(command: RoverCommand, actor = 'operator'): RoverStatus {
  const store = getStore();
  const rover = store.rover;
  const now = new Date().toISOString();

  if (rover.connectionStatus === 'DISCONNECTED') {
    throw new Error('Rover is DISCONNECTED. Reconnect USB serial / Wi-Fi / Demo Bridge before sending commands.');
  }

  if (command === 'STOP') {
    rover.movementState = 'STOPPED';
    rover.lastEvent = 'Operator STOP command executed';
    rover.lastStopReason = 'OPERATOR_ESTOP';
    rover.eventTimestamp = now;
  } else if (command === 'STATUS') {
    rover.lastEvent = 'STATUS telemetry poll acknowledged';
    rover.eventTimestamp = now;
  } else if (command === 'FORWARD') {
    // Non-overridable firmware obstacle-stop invariant
    if (rover.latestDistanceCm !== null && rover.latestDistanceCm < rover.obstacleThresholdCm) {
      rover.movementState = 'OBSTACLE DETECTED';
      rover.lastEvent = `Firmware blocked FORWARD: obstacle at ${rover.latestDistanceCm} cm (<${rover.obstacleThresholdCm} cm)`;
      rover.lastStopReason = 'FIRMWARE_OBSTACLE_STOP';
      rover.eventTimestamp = now;
    } else {
      rover.movementState = 'MOVING';
      rover.lastEvent = 'Drive FORWARD active (supervised low speed)';
      rover.lastStopReason = null;
      rover.eventTimestamp = now;
      if (rover.connectionMode === 'SIMULATED_DEMO' && rover.latestDistanceCm !== null) {
        // Advance tabletop rover toward foam obstacle to demonstrate real firmware stop
        const nextDist = Math.max(12.4, Number((rover.latestDistanceCm - 8.5).toFixed(1)));
        rover.latestDistanceCm = nextDist;
        if (nextDist < rover.obstacleThresholdCm) {
          rover.movementState = 'OBSTACLE DETECTED';
          rover.lastEvent = `HC-SR04 obstacle stop triggered at ${nextDist} cm`;
          rover.lastStopReason = 'FIRMWARE_OBSTACLE_STOP';
          store.alerts.unshift({
            id: `alt-rov-${Date.now()}`,
            severity: 'WARNING',
            sourceModule: 'Tabletop Rover',
            timestamp: now,
            title: `Rover Firmware Obstacle Stop (${nextDist} cm)`,
            description: `HC-SR04 measured ${nextDist} cm (< ${rover.obstacleThresholdCm} cm threshold). Motor drive halted by firmware.`,
            relatedEvidenceId: rover.deviceId,
            acknowledged: false,
            suggestedInvestigation: 'Inspect overhead camera frame and clear obstacle before resuming.',
          });
        }
      }
    }
  } else if (command === 'LEFT' || command === 'RIGHT') {
    rover.movementState = 'MOVING';
    rover.lastEvent = `Supervised pivot ${command}`;
    rover.lastStopReason = null;
    rover.eventTimestamp = now;
    if (rover.connectionMode === 'SIMULATED_DEMO') {
      rover.latestDistanceCm = Number((28 + Math.random() * 22).toFixed(1));
    }
  }

  const evt: RoverTelemetryEvent = {
    id: `rov-evt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    deviceId: rover.deviceId,
    eventType: rover.movementState === 'OBSTACLE DETECTED' ? 'OBSTACLE_STOP' : 'COMMAND',
    receivedTimestamp: now,
    distanceCm: rover.latestDistanceCm,
    unit: 'cm',
    movementState: rover.movementState,
    stopReason: rover.lastStopReason,
    connectionMode: rover.connectionMode,
    dataMode: rover.dataMode,
    dataQuality: rover.latestDistanceCm === null ? 'UNKNOWN' : 'VALID',
  };

  rover.events.unshift(evt);
  if (rover.events.length > 80) rover.events = rover.events.slice(0, 80);
  rover.freshnessSeconds = 0;

  saveStore();
  addActivity('Rover Operations', rover.deviceId, `${command} -> ${rover.movementState} (${rover.latestDistanceCm ?? 'UNKNOWN'} cm)`, rover.dataMode);
  addAuditLog('ROVER_COMMAND', 'Rover Operations', `Command=${command}, State=${rover.movementState}`, actor);
  return rover;
}

export function ingestRoverTelemetry(payload: {
  deviceId?: string;
  distanceCm: number | null;
  movementState?: RoverStatus['movementState'];
  stopReason?: string | null;
  connectionMode?: 'USB_SERIAL' | 'WIFI_BRIDGE' | 'SIMULATED_DEMO';
  batteryVoltage?: number | null;
}): RoverStatus {
  const store = getStore();
  const rover = store.rover;
  const now = new Date().toISOString();

  if (payload.deviceId) rover.deviceId = payload.deviceId.slice(0, 64);
  const dist =
    typeof payload.distanceCm === 'number' && Number.isFinite(payload.distanceCm) && payload.distanceCm >= 0
      ? Number(payload.distanceCm.toFixed(1))
      : null;

  rover.latestDistanceCm = dist;
  rover.connectionStatus = 'CONNECTED';
  rover.connectionMode = payload.connectionMode ?? 'WIFI_BRIDGE';
  rover.dataMode = rover.connectionMode === 'SIMULATED_DEMO' ? 'SIMULATED' : 'LIVE';
  rover.sensorQuality = dist === null ? 'UNKNOWN' : 'NOMINAL';
  rover.batteryVoltage = payload.batteryVoltage ?? rover.batteryVoltage;
  rover.eventTimestamp = now;
  rover.freshnessSeconds = 0;

  if (dist !== null && dist < rover.obstacleThresholdCm) {
    rover.movementState = 'OBSTACLE DETECTED';
    rover.lastStopReason = payload.stopReason ?? 'FIRMWARE_OBSTACLE_STOP';
    rover.lastEvent = `Hardware obstacle stop at ${dist} cm`;
  } else {
    rover.movementState = payload.movementState ?? 'IDLE';
    rover.lastStopReason = payload.stopReason ?? null;
    rover.lastEvent = `Telemetry frame received (${dist ?? 'UNKNOWN'} cm)`;
  }

  rover.events.unshift({
    id: `rov-evt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    deviceId: rover.deviceId,
    eventType: rover.movementState === 'OBSTACLE DETECTED' ? 'OBSTACLE_STOP' : 'TELEMETRY',
    receivedTimestamp: now,
    distanceCm: dist,
    unit: 'cm',
    movementState: rover.movementState,
    stopReason: rover.lastStopReason,
    connectionMode: rover.connectionMode,
    dataMode: rover.dataMode,
    dataQuality: dist === null ? 'UNKNOWN' : 'VALID',
  });
  if (rover.events.length > 80) rover.events = rover.events.slice(0, 80);

  saveStore();
  return rover;
}

export function setRoverConnectionState(connected: boolean, mode: RoverStatus['connectionMode'], reason?: string): RoverStatus {
  const store = getStore();
  const rover = store.rover;
  const now = new Date().toISOString();

  rover.connectionStatus = connected ? 'CONNECTED' : 'DISCONNECTED';
  rover.connectionMode = connected ? mode : 'OFFLINE';
  rover.dataMode = connected ? (mode === 'SIMULATED_DEMO' ? 'SIMULATED' : 'LIVE') : 'SIMULATED';
  if (!connected) {
    rover.movementState = 'STOPPED';
    rover.lastStopReason = reason || 'HEARTBEAT_TIMEOUT';
    rover.lastEvent = `Communication link closed (${rover.lastStopReason}) — Firmware Safe-Stop`;
    rover.latestDistanceCm = null;
    rover.sensorQuality = 'UNKNOWN';
    store.alerts.unshift({
      id: `alt-rov-disc-${Date.now()}`,
      severity: 'CRITICAL',
      sourceModule: 'Tabletop Rover',
      timestamp: now,
      title: 'Rover Communication Link Lost — Firmware Safe-Stop',
      description: `Telemetry link disconnected (${rover.lastStopReason}). Motor outputs disabled and sensor marked UNKNOWN.`,
      relatedEvidenceId: rover.deviceId,
      acknowledged: false,
      suggestedInvestigation: 'Verify ESP32 USB serial / Wi-Fi heartbeat and reconnect.',
    });
  } else {
    rover.movementState = 'IDLE';
    rover.lastStopReason = null;
    rover.lastEvent = `Connected via ${mode}`;
    rover.latestDistanceCm = mode === 'SIMULATED_DEMO' ? 42.5 : rover.latestDistanceCm;
    rover.sensorQuality = rover.latestDistanceCm === null ? 'UNKNOWN' : 'NOMINAL';
  }
  rover.eventTimestamp = now;

  rover.events.unshift({
    id: `rov-evt-${Date.now()}`,
    deviceId: rover.deviceId,
    eventType: !connected ? 'HEARTBEAT_STOP' : 'CONNECTION',
    receivedTimestamp: now,
    distanceCm: rover.latestDistanceCm,
    unit: 'cm',
    movementState: rover.movementState,
    stopReason: rover.lastStopReason,
    connectionMode: rover.connectionMode,
    dataMode: rover.dataMode,
    dataQuality: rover.latestDistanceCm === null ? 'UNKNOWN' : 'VALID',
  });

  saveStore();
  addActivity('Rover Operations', rover.deviceId, rover.lastEvent, rover.dataMode);
  return rover;
}
