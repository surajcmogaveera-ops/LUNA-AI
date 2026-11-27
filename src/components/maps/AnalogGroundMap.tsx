import { useState } from 'react';
import { APIProvider, AdvancedMarker, InfoWindow, Map as GoogleMap, useAdvancedMarkerRef } from '@vis.gl/react-google-maps';
import { MapPin, Radio } from 'lucide-react';
import { TruthBadge } from '../common/TruthBadge.tsx';

export interface AnalogSite {
  id: string;
  name: string;
  category: 'DSN_STATION' | 'LUNAR_ANALOG' | 'LAUNCH_COMPLEX';
  lat: number;
  lng: number;
  location: string;
  role: string;
  notes: string;
}

const ANALOG_SITES: AnalogSite[] = [
  {
    id: 'site-meteor-crater',
    name: 'Barringer Meteor Crater Lunar Analog Field',
    category: 'LUNAR_ANALOG',
    lat: 35.0278,
    lng: -111.0225,
    location: 'Winslow, Arizona, USA',
    role: 'Impact crater morphology & Apollo astronaut traverse training site',
    notes: 'Used historically for lunar geology and crater-rim slope analog validation.',
  },
  {
    id: 'site-jpl-marsyard',
    name: 'JPL Planetary Robotics Analog Testbed',
    category: 'LUNAR_ANALOG',
    lat: 34.2014,
    lng: -118.1714,
    location: 'Pasadena, California, USA',
    role: 'Surface mobility & obstacle-avoidance hardware analog testing',
    notes: 'Reference analog testbed for rover mobility and sensor verification.',
  },
  {
    id: 'site-dsn-goldstone',
    name: 'NASA Deep Space Network — Goldstone (GDSCC)',
    category: 'DSN_STATION',
    lat: 35.4267,
    lng: -116.89,
    location: 'Mojave Desert, California, USA',
    role: 'Primary lunar & cislunar S/X/Ka-band telemetry ground station',
    notes: 'Supports LRO, CAPSTONE, and Artemis cislunar radiometric tracking.',
  },
  {
    id: 'site-dsn-madrid',
    name: 'NASA Deep Space Network — Madrid (MDSCC)',
    category: 'DSN_STATION',
    lat: 40.4314,
    lng: -4.2481,
    location: 'Robledo de Chavela, Spain',
    role: 'Eastern Atlantic cislunar uplink & telemetry antenna complex',
    notes: 'Provides 120° longitudinal coverage for continuous lunar communications.',
  },
  {
    id: 'site-dsn-canberra',
    name: 'NASA Deep Space Network — Canberra (CDSCC)',
    category: 'DSN_STATION',
    lat: -35.4014,
    lng: 148.9817,
    location: 'Tidbinbilla, Australia',
    role: 'Southern hemisphere lunar south pole tracking complex',
    notes: 'Critical visibility geometry for Shackleton & South Pole trajectories.',
  },
  {
    id: 'site-ksc-lc39',
    name: 'Kennedy Space Center — Launch Complex 39B',
    category: 'LAUNCH_COMPLEX',
    lat: 28.6272,
    lng: -80.6208,
    location: 'Merritt Island, Florida, USA',
    role: 'Artemis lunar launch complex',
    notes: 'Nominal departure corridor referenced in cislunar mission planning.',
  },
];

function SiteMarker({
  site,
  isSelected,
  onSelect,
}: {
  site: AnalogSite;
  isSelected: boolean;
  onSelect: (site: AnalogSite) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  const pinColor =
    site.category === 'DSN_STATION' ? '#00d5ff' : site.category === 'LUNAR_ANALOG' ? '#f59e0b' : '#10b981';

  return (
    <>
      <AdvancedMarker ref={markerRef} position={{ lat: site.lat, lng: site.lng }} onClick={() => onSelect(site)} title={site.name}>
        <div
          style={{
            width: '18px',
            height: '18px',
            borderRadius: '4px',
            backgroundColor: pinColor,
            border: '2px solid #050b16',
            boxShadow: '0 2px 6px rgba(0,0,0,0.45)',
          }}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} onCloseClick={() => onSelect(site)}>
          <div className="max-w-[240px] p-1 text-slate-900">
            <div className="text-xs font-bold">{site.name}</div>
            <div className="text-[11px] text-slate-600 mt-0.5">{site.location}</div>
            <div className="mt-1.5 text-[11px] font-medium text-sky-700">{site.role}</div>
            <p className="mt-1 text-[11px] text-slate-700">{site.notes}</p>
            <div className="mt-1 font-mono text-[10px] text-slate-500">
              {site.lat.toFixed(4)}°, {site.lng.toFixed(4)}°
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function AnalogGroundMap() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [selectedSite, setSelectedSite] = useState<AnalogSite | null>(ANALOG_SITES[0]);
  const [filter, setFilter] = useState<'ALL' | AnalogSite['category']>('ALL');
  const [center, setCenter] = useState<{ lat: number; lng: number }>({ lat: 30, lng: -45 });
  const [zoom, setZoom] = useState(2);

  const visibleSites = ANALOG_SITES.filter((s) => filter === 'ALL' || s.category === filter);

  const handleFocusSite = (site: AnalogSite) => {
    setSelectedSite(site);
    setCenter({ lat: site.lat, lng: site.lng });
    setZoom(6);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Terrestrial Lunar Analog Sites & NASA Deep Space Network Stations
            </h3>
            <TruthBadge mode="SAMPLE" compact />
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Interactive Google Maps Platform geospatial reference for Earth-based rover testbeds and lunar telemetry stations.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'DSN_STATION', 'LUNAR_ANALOG', 'LAUNCH_COMPLEX'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`rounded-sm border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                filter === cat
                  ? 'border-sky-500 bg-sky-500/10 text-sky-700 dark:border-cyan-400 dark:bg-cyan-500/15 dark:text-cyan-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-950">
          {!apiKey ? (
            <div className="flex h-[420px] flex-col items-center justify-center p-6 text-center text-slate-300">
              <Radio className="h-8 w-8 text-amber-400 mb-3" />
              <div className="text-sm font-semibold">Google Maps API Key Not Injected</div>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                VITE_GOOGLE_MAPS_API_KEY was not detected in the current client environment. Use the station index on the right to inspect coordinates.
              </p>
            </div>
          ) : (
            <div style={{ width: '100%', height: '420px' }}>
              <APIProvider apiKey={apiKey}>
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  center={center}
                  zoom={zoom}
                  onCameraChanged={(ev) => {
                    setCenter(ev.detail.center);
                    setZoom(ev.detail.zoom);
                  }}
                  gestureHandling="greedy"
                  style={{ width: '100%', height: '100%' }}
                >
                  {visibleSites.map((site) => (
                    <SiteMarker
                      key={site.id}
                      site={site}
                      isSelected={selectedSite?.id === site.id}
                      onSelect={(s) => setSelectedSite((prev) => (prev?.id === s.id ? null : s))}
                    />
                  ))}
                </GoogleMap>
              </APIProvider>
            </div>
          )}
        </div>

        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] divide-y divide-slate-200 dark:divide-slate-800 max-h-[420px] overflow-y-auto">
          {visibleSites.map((site) => {
            const active = selectedSite?.id === site.id;
            return (
              <button
                key={site.id}
                type="button"
                onClick={() => handleFocusSite(site)}
                className={`w-full p-3 text-left transition-colors ${
                  active ? 'bg-sky-50 dark:bg-cyan-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <MapPin className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400 shrink-0" />
                    <span>{site.name}</span>
                  </div>
                </div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{site.location}</div>
                <div className="mt-1 font-mono text-[10px] text-slate-500">
                  {site.lat.toFixed(3)}°, {site.lng.toFixed(3)}° · {site.category.replace('_', ' ')}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
