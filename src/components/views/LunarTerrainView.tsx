import { useState, type ChangeEvent, type MouseEvent } from 'react';
import { Columns, Compass, Globe2, Grid3x3, MapPin, Mountain, Plus, Upload, ZoomIn, ZoomOut } from 'lucide-react';
import type { TerrainGridCell, TerrainPlate, TerrainReviewStatus } from '../../types/mission.ts';
import { TruthBadge } from '../common/TruthBadge.tsx';
import { ErrorBoundary } from '../common/ErrorBoundary.tsx';
import { Lunar3DViewport } from '../three/Lunar3DViewport.tsx';
import { AnalogGroundMap } from '../maps/AnalogGroundMap.tsx';

interface LunarTerrainViewProps {
  plates: TerrainPlate[];
  onPlatesUpdated: (plates: TerrainPlate[]) => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

const CELL_STATUS_COLORS: Record<TerrainReviewStatus, string> = {
  'CLEAR FOR REVIEW': 'border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25',
  'REVIEW REQUIRED': 'border-amber-400/60 bg-amber-500/20 hover:bg-amber-500/30',
  'OBSTACLE ANNOTATED': 'border-rose-500/70 bg-rose-500/25 hover:bg-rose-500/35',
  UNKNOWN: 'border-slate-400/50 bg-slate-900/55 hover:bg-slate-800/70',
  UNCLASSIFIED: 'border-indigo-400/50 bg-indigo-500/15 hover:bg-indigo-500/25',
};

export function LunarTerrainView({ plates, onPlatesUpdated, onNotify }: LunarTerrainViewProps) {
  const [selectedPlateId, setSelectedPlateId] = useState<string>(plates[0]?.id ?? '');
  const [subTab, setSubTab] = useState<'inspector' | 'compare' | 'traverse' | '3d-terrain' | 'analog-map'>('inspector');
  const [showGrid, setShowGrid] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [selectedCell, setSelectedCell] = useState<TerrainGridCell | null>(plates[0]?.cells[0] ?? null);
  const [markerMode, setMarkerMode] = useState(false);
  const [markerLabel, setMarkerLabel] = useState('');
  const [markerNote, setMarkerNote] = useState('');
  const [pendingCoords, setPendingCoords] = useState<{ xPct: number; yPct: number } | null>(null);
  const [comparePlateBId, setComparePlateBId] = useState<string>(plates[1]?.id ?? plates[0]?.id ?? '');
  const [uploading, setUploading] = useState(false);
  const [obstacleHeightM, setObstacleHeightM] = useState(2.0);
  const [traverseStartId, setTraverseStartId] = useState<string>(plates[0]?.cells[0]?.id ?? '');
  const [traverseEndId, setTraverseEndId] = useState<string>(plates[0]?.cells[8]?.id ?? plates[0]?.cells[1]?.id ?? '');

  const activePlate = plates.find((p) => p.id === selectedPlateId) ?? plates[0];
  const comparePlateB = plates.find((p) => p.id === comparePlateBId) ?? plates[1] ?? plates[0];

  const handleSelectPlate = (id: string) => {
    setSelectedPlateId(id);
    const p = plates.find((pl) => pl.id === id);
    setSelectedCell(p?.cells[0] ?? null);
    setTraverseStartId(p?.cells[0]?.id ?? '');
    setTraverseEndId(p?.cells[p.cells.length - 1]?.id ?? '');
    setZoom(1);
  };

  const handleImageClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!markerMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setPendingCoords({ xPct: Number(xPct.toFixed(1)), yPct: Number(yPct.toFixed(1)) });
  };

  const handleAddMarker = async () => {
    if (!activePlate || !pendingCoords || !markerLabel.trim()) return;
    try {
      const res = await fetch(`/api/v1/terrain/${activePlate.id}/markers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          xPct: pendingCoords.xPct,
          yPct: pendingCoords.yPct,
          label: markerLabel.trim(),
          note: markerNote.trim(),
        }),
      });
      if (!res.ok) throw new Error('Failed to save marker');
      const data = (await res.json()) as { plate: TerrainPlate };
      onPlatesUpdated(plates.map((p) => (p.id === data.plate.id ? data.plate : p)));
      setMarkerLabel('');
      setMarkerNote('');
      setPendingCoords(null);
      setMarkerMode(false);
      onNotify(`Saved custom marker on ${activePlate.name}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Marker creation failed', 'error');
    }
  };

  const handleUpdateCellStatus = async (status: TerrainReviewStatus) => {
    if (!activePlate || !selectedCell) return;
    try {
      const res = await fetch(`/api/v1/terrain/${activePlate.id}/cells/${selectedCell.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewStatus: status }),
      });
      if (!res.ok) throw new Error('Failed to update cell status');
      const data = (await res.json()) as { cell: TerrainGridCell; plate: TerrainPlate };
      onPlatesUpdated(plates.map((p) => (p.id === data.plate.id ? data.plate : p)));
      setSelectedCell(data.cell);
      onNotify(`Updated cell ${data.cell.cellCode} to ${status}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Cell update failed', 'error');
    }
  };

  const handleUploadImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please select a valid PNG, JPG, or WEBP terrain image.', 'error');
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('File read failed'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/v1/terrain/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: file.name.replace(/\.[^.]+$/, ''),
          region: 'Operator Uploaded Imagery',
          imageDataUrl: dataUrl,
          imageryType: 'USER_UPLOADED',
          resolution: 'Operator frame (uncalibrated)',
        }),
      });
      if (!res.ok) throw new Error('Upload failed');
      const data = (await res.json()) as { plate: TerrainPlate };
      const next = [data.plate, ...plates];
      onPlatesUpdated(next);
      setSelectedPlateId(data.plate.id);
      setSelectedCell(data.plate.cells[0] ?? null);
      onNotify(`Uploaded "${data.plate.name}" for grid review.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Image upload failed', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  if (!activePlate) return null;

  const incidenceRad =
    activePlate.solarIncidenceDeg !== null ? (activePlate.solarIncidenceDeg * Math.PI) / 180 : null;
  const estimatedShadowLengthM =
    incidenceRad !== null && activePlate.solarIncidenceDeg !== null && activePlate.solarIncidenceDeg < 89.5
      ? Number((obstacleHeightM * Math.tan(incidenceRad)).toFixed(2))
      : null;

  const startCell = activePlate.cells.find((c) => c.id === traverseStartId) ?? activePlate.cells[0];
  const endCell = activePlate.cells.find((c) => c.id === traverseEndId) ?? activePlate.cells[activePlate.cells.length - 1];
  const pathCells =
    startCell && endCell
      ? activePlate.cells.filter(
          (c) =>
            c.row >= Math.min(startCell.row, endCell.row) &&
            c.row <= Math.max(startCell.row, endCell.row) &&
            c.col >= Math.min(startCell.col, endCell.col) &&
            c.col <= Math.max(startCell.col, endCell.col)
        )
      : [];

  return (
    <div className="space-y-5">
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div>
          <div className="flex items-center gap-2">
            <Mountain className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Lunar Terrain Intelligence & Analog Network
            </h1>
            <TruthBadge mode={activePlate.dataMode} compact />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Inspect grid annotations, permanent-shadow unknowns, custom operator markers, shadow geometry, 3D crater relief, and analog testbeds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'inspector', label: 'Plate & Grid Inspector', icon: Grid3x3 },
            { id: 'compare', label: 'Compare Plates', icon: Columns },
            { id: 'traverse', label: 'Shadow & Traverse Planner', icon: Compass },
            { id: '3d-terrain', label: '3D Crater Relief', icon: Mountain },
            { id: 'analog-map', label: 'Analog & DSN Map', icon: Globe2 },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as typeof subTab)}
                className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1.5 text-xs font-medium ${
                  subTab === t.id
                    ? 'border-sky-600 bg-sky-500/10 text-sky-700 dark:border-cyan-400 dark:bg-cyan-500/15 dark:text-cyan-300'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'traverse' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Solar Incidence Shadow-Length Estimator
              </h2>
              <TruthBadge mode={activePlate.dataMode} compact />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Computes theoretical horizontal shadow projection (`L = H × tan(incidence)`) on flat ground for the selected plate&apos;s solar incidence angle.
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-3">
                <div className="text-slate-500">Plate Solar Incidence</div>
                <div className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-slate-100">
                  {activePlate.solarIncidenceDeg !== null ? `${activePlate.solarIncidenceDeg}°` : 'UNKNOWN'}
                </div>
              </div>
              <div className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-3">
                <div className="text-slate-500">Projected Shadow Length</div>
                <div className="mt-1 font-mono text-lg font-bold text-sky-700 dark:text-cyan-400 tabular-nums">
                  {estimatedShadowLengthM !== null ? `${estimatedShadowLengthM} m` : 'UNKNOWN'}
                </div>
              </div>
            </div>
            <label className="block text-xs space-y-1">
              <span className="font-mono text-[11px] text-slate-500">
                Reference Boulder / Crater Rim Height: <strong>{obstacleHeightM.toFixed(1)} m</strong>
              </span>
              <input
                type="range"
                min={0.5}
                max={15}
                step={0.5}
                value={obstacleHeightM}
                onChange={(e) => setObstacleHeightM(Number(e.target.value))}
                className="w-full"
              />
            </label>
          </div>

          <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Educational Grid Corridor Review
              </h2>
              <TruthBadge mode="SIMULATED" compact />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className="font-mono text-[10px] uppercase text-slate-500">Start Cell</span>
                <select
                  value={traverseStartId}
                  onChange={(e) => setTraverseStartId(e.target.value)}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-2 py-1.5"
                >
                  {activePlate.cells.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.cellCode} ({c.reviewStatus})
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-mono text-[10px] uppercase text-slate-500">Target Cell</span>
                <select
                  value={traverseEndId}
                  onChange={(e) => setTraverseEndId(e.target.value)}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-2 py-1.5"
                >
                  {activePlate.cells.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.cellCode} ({c.reviewStatus})
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-3 text-xs space-y-1.5">
              <div className="font-mono text-[11px] text-slate-500">
                Bounding Corridor Cells ({pathCells.length}):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {pathCells.map((c) => (
                  <span
                    key={c.id}
                    className={`rounded-sm border px-2 py-0.5 font-mono text-[10px] ${
                      c.reviewStatus === 'CLEAR FOR REVIEW'
                        ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-300'
                        : c.reviewStatus === 'UNKNOWN'
                        ? 'border-slate-500/50 text-slate-400'
                        : 'border-amber-500/50 text-amber-600 dark:text-amber-300'
                    }`}
                  >
                    {c.cellCode}: {c.reviewStatus}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === '3d-terrain' && (
        <ErrorBoundary fallbackTitle="3D Crater Viewport Fault">
          <Lunar3DViewport mode="crater-terrain" heightClass="h-[480px]" />
        </ErrorBoundary>
      )}

      {subTab === 'analog-map' && (
        <ErrorBoundary fallbackTitle="Google Maps Analog Network Fault">
          <AnalogGroundMap />
        </ErrorBoundary>
      )}

      {subTab === 'compare' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[
            { plate: activePlate, setter: handleSelectPlate, label: 'Reference Plate A' },
            { plate: comparePlateB, setter: setComparePlateBId, label: 'Comparison Plate B' },
          ].map((slot, idx) => (
            <div key={idx} className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase text-slate-500">{slot.label}</span>
                <TruthBadge mode={slot.plate.dataMode} compact />
              </div>
              <select
                value={slot.plate.id}
                onChange={(e) => slot.setter(e.target.value)}
                className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-2.5 py-1.5 text-xs"
              >
                {plates.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <div className="overflow-hidden rounded border border-slate-200 dark:border-slate-800 bg-slate-950">
                <img src={slot.plate.imageUrl} alt={slot.plate.name} className="h-64 w-full object-cover" />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div>
                  <span className="text-slate-500">Solar Incidence:</span>{' '}
                  {slot.plate.solarIncidenceDeg !== null ? `${slot.plate.solarIncidenceDeg}°` : 'UNKNOWN'}
                </div>
                <div>
                  <span className="text-slate-500">Resolution:</span> {slot.plate.resolution}
                </div>
                <div className="col-span-2 text-slate-500">{slot.plate.limitations}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'inspector' && (
        <>
          {/* Plate selector + upload */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {plates.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPlate(p.id)}
                  className={`rounded border px-3 py-1.5 text-xs font-medium text-left ${
                    p.id === activePlate.id
                      ? 'border-sky-600 bg-sky-500/10 text-sky-700 dark:border-cyan-400 dark:bg-cyan-500/15 dark:text-cyan-300'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0a1424] px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload Survey Frame'}</span>
              <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Interactive Terrain Viewer */}
            <div className="lg:col-span-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                  {activePlate.sourceIdentifier} · {activePlate.resolution}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))))}
                    className="rounded border border-slate-300 dark:border-slate-700 p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="Zoom in"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                    className="rounded border border-slate-300 dark:border-slate-700 p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="Zoom out"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGrid((g) => !g)}
                    className={`rounded border px-2 py-1 text-xs font-mono ${
                      showGrid ? 'border-cyan-500 text-sky-700 dark:text-cyan-300' : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    Grid: {showGrid ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMarkerMode((m) => !m);
                      setPendingCoords(null);
                    }}
                    className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-mono ${
                      markerMode
                        ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <Plus className="h-3 w-3" />
                    {markerMode ? 'Click Image to Place' : 'Add Marker'}
                  </button>
                </div>
              </div>

              <div className="relative overflow-auto rounded border border-slate-200 dark:border-slate-800 bg-slate-950 max-h-[460px]">
                <div
                  onClick={handleImageClick}
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
                  className={`relative transition-transform ${markerMode ? 'cursor-crosshair' : ''}`}
                >
                  <img src={activePlate.imageUrl} alt={activePlate.name} className="w-full h-[380px] object-cover select-none" />

                  {/* Inspectable Grid Overlay */}
                  {showGrid && !markerMode && (
                    <div className="absolute inset-0 grid grid-cols-4 auto-rows-fr">
                      {activePlate.cells.map((cell) => {
                        const isSelected = selectedCell?.id === cell.id;
                        return (
                          <button
                            key={cell.id}
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              setSelectedCell(cell);
                            }}
                            className={`relative border p-1.5 text-left transition-colors ${CELL_STATUS_COLORS[cell.reviewStatus]} ${
                              isSelected ? 'ring-2 ring-cyan-400' : ''
                            }`}
                          >
                            <span className="font-mono text-[10px] font-bold text-white bg-slate-950/75 px-1 py-0.5 rounded-sm">
                              {cell.cellCode}
                            </span>
                            <div className="mt-1 font-mono text-[9px] uppercase text-white/90 drop-shadow">
                              {cell.reviewStatus}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Custom Markers */}
                  {activePlate.customMarkers.map((mk) => (
                    <div
                      key={mk.id}
                      style={{ left: `${mk.xPct}%`, top: `${mk.yPct}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                    >
                      <div className="flex items-center gap-1 rounded-sm border border-cyan-400 bg-slate-950/90 px-1.5 py-0.5 text-[10px] font-mono text-cyan-300 shadow">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span>{mk.label}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {pendingCoords && (
                <div className="rounded border border-amber-500/40 bg-amber-500/10 p-3 space-y-2">
                  <div className="font-mono text-xs text-amber-700 dark:text-amber-300">
                    New Marker at ({pendingCoords.xPct}%, {pendingCoords.yPct}%)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={markerLabel}
                      onChange={(e) => setMarkerLabel(e.target.value)}
                      placeholder="Marker label (e.g., Boulder Cluster)"
                      className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#050b16] px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={markerNote}
                      onChange={(e) => setMarkerNote(e.target.value)}
                      placeholder="Observation note..."
                      className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#050b16] px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleAddMarker}
                      className="rounded bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700"
                    >
                      Save Marker
                    </button>
                  </div>
                </div>
              )}

              <div className="text-xs text-slate-500 dark:text-slate-400">
                <strong>Limitation Disclosure:</strong> {activePlate.limitations}
              </div>
            </div>

            {/* Cell Evidence Drawer */}
            <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4 space-y-4">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-500">Cell Evidence Drawer</div>
                <div className="mt-1 flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                    {selectedCell ? `Cell ${selectedCell.cellCode}` : 'Select a grid cell'}
                  </h2>
                  {selectedCell && <TruthBadge mode={selectedCell.dataMode} compact />}
                </div>
              </div>

              {selectedCell ? (
                <div className="space-y-3 text-xs">
                  <div className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-2.5 space-y-1.5">
                    <div>
                      <span className="text-slate-500">Status:</span>{' '}
                      <strong className="font-mono text-slate-900 dark:text-slate-100">{selectedCell.reviewStatus}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Coordinates:</span>{' '}
                      <span className="font-mono">{selectedCell.coordinates ?? 'UNAVAILABLE'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Method:</span> {selectedCell.detectionMethod}
                    </div>
                    <div>
                      <span className="text-slate-500">Rule Version:</span>{' '}
                      <span className="font-mono">{selectedCell.ruleVersion}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Confidence:</span>{' '}
                      <span className="font-mono">
                        {selectedCell.confidence !== null ? `${selectedCell.confidence}%` : 'OMITTED'}
                      </span>
                      <div className="text-[11px] text-slate-500 mt-0.5">{selectedCell.confidenceNote}</div>
                    </div>
                  </div>

                  <div>
                    <div className="font-medium text-slate-700 dark:text-slate-200 mb-1">Morphological Annotation</div>
                    <p className="text-slate-600 dark:text-slate-300">{selectedCell.annotation}</p>
                  </div>

                  <div>
                    <div className="font-medium text-slate-700 dark:text-slate-200 mb-1">Limitations</div>
                    <p className="text-slate-500 dark:text-slate-400">{selectedCell.limitations}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500 mb-2">
                      Update Review Classification
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        ['CLEAR FOR REVIEW', 'REVIEW REQUIRED', 'OBSTACLE ANNOTATED', 'UNKNOWN'] as TerrainReviewStatus[]
                      ).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleUpdateCellStatus(st)}
                          className={`rounded-sm border px-2 py-1 font-mono text-[10px] ${
                            selectedCell.reviewStatus === st
                              ? 'border-sky-600 bg-sky-500/15 text-sky-700 dark:text-cyan-300'
                              : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Click any grid sector on the terrain viewer to inspect provenance.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
