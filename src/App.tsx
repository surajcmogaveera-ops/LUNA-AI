import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  AlertTriangle,
  Bell,
  BookOpen,
  Bot,
  Compass,
  Cpu,
  Database,
  FileText,
  GitBranch,
  Menu,
  Moon,
  Mountain,
  Orbit,
  PanelLeftClose,
  PanelLeftOpen,
  PlayCircle,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type {
  ActivityEvent,
  DataSourceHealth,
  MissionAlert,
  MissionScenario,
  NavSection,
  OrbitalConjunctionEvent,
  RoverStatus,
  SolarModuleData,
  TerrainPlate,
} from './types/mission.ts';
import { googleSignIn, initAuth, logout, syncWorkspaceToFirestore, testConnection } from './lib/firebase.ts';
import { CommandPalette } from './components/common/CommandPalette.tsx';
import { MissionOverviewView } from './components/views/MissionOverviewView.tsx';
import { LunarTerrainView } from './components/views/LunarTerrainView.tsx';
import { SolarIntelligenceView } from './components/views/SolarIntelligenceView.tsx';
import { OrbitalIntelligenceView } from './components/views/OrbitalIntelligenceView.tsx';
import { RoverOperationsView } from './components/views/RoverOperationsView.tsx';
import { LunaAiView } from './components/views/LunaAiView.tsx';
import { EvidenceExplorerView } from './components/views/EvidenceExplorerView.tsx';
import { MissionSimulatorView } from './components/views/MissionSimulatorView.tsx';
import { MissionReportsView } from './components/views/MissionReportsView.tsx';
import { KnowledgeBaseView } from './components/views/KnowledgeBaseView.tsx';
import { DataSourcesView } from './components/views/DataSourcesView.tsx';
import { SystemMonitoringView } from './components/views/SystemMonitoringView.tsx';
import { SettingsView } from './components/views/SettingsView.tsx';

interface OverviewPayload {
  activeMissionId: string;
  activeScenario: MissionScenario;
  scenarios: MissionScenario[];
  terrainPlates: TerrainPlate[];
  solar: SolarModuleData;
  orbitalEvents: OrbitalConjunctionEvent[];
  rover: RoverStatus;
  alerts: MissionAlert[];
  activities: ActivityEvent[];
  dataSources: DataSourceHealth[];
}

const NAV_GROUPS: Array<{
  heading: string;
  items: Array<{ id: NavSection; label: string; icon: typeof Compass }>;
}> = [
  {
    heading: 'Mission Intelligence',
    items: [
      { id: 'overview', label: 'Mission Overview', icon: Compass },
      { id: 'terrain', label: 'Lunar Terrain', icon: Mountain },
      { id: 'solar', label: 'Solar Activity', icon: Sun },
      { id: 'orbital', label: 'Orbital Events', icon: Orbit },
    ],
  },
  {
    heading: 'Robotics & AI',
    items: [
      { id: 'rover', label: 'Tabletop Rover', icon: Cpu },
      { id: 'luna-ai', label: 'LUNA AI & Media', icon: Bot },
      { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
    ],
  },
  {
    heading: 'Analysis & Reports',
    items: [
      { id: 'evidence', label: 'Evidence Explorer', icon: GitBranch },
      { id: 'simulator', label: 'Mission Simulator', icon: PlayCircle },
      { id: 'reports', label: 'Mission Reports', icon: FileText },
    ],
  },
  {
    heading: 'Operations',
    items: [
      { id: 'data-sources', label: 'Data Sources', icon: Database },
      { id: 'monitoring', label: 'System Monitoring', icon: Bell },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function App() {
  const [section, setSection] = useState<NavSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('lrd_theme') as 'dark' | 'light') || 'dark';
  });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [utcClock, setUtcClock] = useState(() => new Date().toISOString().slice(11, 19));
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<{ msg: string; tone: 'info' | 'error' } | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [refreshingSolar, setRefreshingSolar] = useState(false);

  const notify = useCallback((msg: string, tone: 'info' | 'error' = 'info') => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 4200);
  }, []);

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/overview');
      if (res.ok) {
        const data = (await res.json()) as OverviewPayload;
        setOverview(data);
      }
    } catch {
      // retryable
    }
  }, []);

  useEffect(() => {
    loadOverview();
    testConnection().catch(() => {});
    const unsubAuth = initAuth((u) => setUser(u));
    return () => unsubAuth();
  }, [loadOverview]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('lrd_theme', theme);
  }, [theme]);

  useEffect(() => {
    const timer = setInterval(() => {
      setUtcClock(new Date().toISOString().slice(11, 19));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('gmp-quota-exceeded', onQuota);
    };
  }, []);

  const handleRefreshSolar = async () => {
    setRefreshingSolar(true);
    try {
      const res = await fetch('/api/v1/solar?refresh=true');
      const solar = (await res.json()) as SolarModuleData;
      setOverview((prev) => (prev ? { ...prev, solar } : prev));
      await loadOverview();
      notify(`NOAA Solar feed synced (${solar.dataMode} · ${solar.currentFlareClass})`);
    } catch {
      notify('Unable to refresh NOAA feed.', 'error');
    } finally {
      setRefreshingSolar(false);
    }
  };

  const handleSelectScenario = async (scenarioId: string) => {
    try {
      const res = await fetch('/api/v1/scenarios/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenarioId }),
      });
      if (!res.ok) throw new Error('Scenario switch failed');
      await loadOverview();
      if (user) {
        syncWorkspaceToFirestore(user.uid, { activeScenarioId: scenarioId }).catch(() => {});
      }
      notify('Active mission scenario updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Scenario update failed', 'error');
    }
  };

  const handleGenerateBrief = async () => {
    try {
      const res = await fetch('/api/v1/reports/mission-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportType: 'complete-brief' }),
      });
      if (!res.ok) throw new Error('Brief generation failed');
      setSection('reports');
      notify('Compiled complete mission brief — ready for PDF/CSV/JSON export.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Report generation failed', 'error');
    }
  };

  const handleAcknowledgeAlert = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/alerts/${id}/acknowledge`, { method: 'POST' });
      if (res.ok) {
        await loadOverview();
        notify('Alert acknowledged.');
      }
    } catch {
      notify('Failed to acknowledge alert', 'error');
    }
  };

  const handleSignIn = async () => {
    try {
      const { user: signedUser } = await googleSignIn(true);
      notify(`Signed in as ${signedUser.displayName || signedUser.email}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Google Sign-In cancelled', 'error');
    }
  };

  const handleSignOut = async () => {
    await logout();
    notify('Signed out of operator session.');
  };

  const unackCount = overview ? overview.alerts.filter((a) => !a.acknowledged).length : 0;

  return (
    <div className={`min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] ${reducedMotion ? 'motion-reduce' : ''}`}>
      {/* Case A: Google Maps Platform Quota Exceeded Sticky Banner */}
      {mapsQuotaExceeded && (
        <div
          id="maps-quota-banner"
          className="sticky top-0 z-50 border-b border-amber-500/60 bg-amber-950 text-amber-100 px-4 py-2.5 text-xs flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            <span>
              <strong>Google Maps Demo Quota Reached:</strong> The free tier for the built-in Maps demo key is exhausted. Set up a paid Google Cloud billing project in Settings or deploy with your own project key to restore map tiles.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMapsQuotaExceeded(false)}
            className="rounded border border-amber-400/50 px-2 py-0.5 text-[11px] hover:bg-amber-900"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={`hidden md:flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#07101f] transition-all shrink-0 ${
            sidebarCollapsed ? 'w-16' : 'w-60'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-3.5 h-14">
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
                  LUNAR RISK DESK
                </div>
                <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-sky-700 dark:text-cyan-400">
                  MISSION INTELLIGENCE
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              title={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-2.5 space-y-4">
            {NAV_GROUPS.map((grp) => (
              <div key={grp.heading} className="space-y-0.5">
                {!sidebarCollapsed && (
                  <div className="px-2.5 pb-1 font-mono text-[9px] uppercase tracking-[0.14em] text-slate-400">
                    {grp.heading}
                  </div>
                )}
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSection(item.id)}
                      title={item.label}
                      className={`flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-sky-500/10 text-sky-700 dark:bg-cyan-500/15 dark:text-cyan-300 border border-sky-500/30 dark:border-cyan-500/30'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 border border-transparent'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      {!sidebarCollapsed && item.id === 'monitoring' && unackCount > 0 && (
                        <span className="ml-auto font-mono text-[10px] font-bold text-amber-600 dark:text-amber-300">
                          {unackCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          {!sidebarCollapsed && (
            <div className="border-t border-slate-200 dark:border-slate-800 p-3 text-[10px] font-mono text-slate-500">
              <div>EDUCATIONAL PROTOTYPE</div>
              <div className="mt-0.5 text-slate-400">SEPARATE SCIENTIFIC EVIDENCE</div>
            </div>
          )}
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <div className="w-64 bg-white dark:bg-[#07101f] border-r border-slate-200 dark:border-slate-800 flex flex-col">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 h-14">
                <span className="font-display text-sm font-bold">LUNAR RISK DESK</span>
                <button type="button" onClick={() => setMobileMenuOpen(false)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-2.5 space-y-3">
                {NAV_GROUPS.map((grp) => (
                  <div key={grp.heading} className="space-y-0.5">
                    <div className="px-2.5 pb-1 font-mono text-[9px] uppercase tracking-[0.14em] text-slate-400">
                      {grp.heading}
                    </div>
                    {grp.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSection(item.id);
                            setMobileMenuOpen(false);
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-xs font-medium ${
                            section === item.id
                              ? 'bg-sky-500/10 text-sky-700 dark:text-cyan-300'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </nav>
            </div>
            <div className="flex-1 bg-slate-950/60" onClick={() => setMobileMenuOpen(false)} />
          </div>
        )}

        {/* Main Content Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Compact Top Bar */}
          <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#07101f]/95 px-4 h-14">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="md:hidden rounded p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Menu className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="flex items-center gap-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-3 py-1.5 text-xs text-slate-500 hover:border-cyan-400 min-w-[200px] sm:min-w-[290px]"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="truncate">Search workspace or ask LUNA...</span>
                <kbd className="ml-auto font-mono text-[10px] text-slate-400">⌘K</kbd>
              </button>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden sm:flex items-center gap-2 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                <Activity className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400" />
                <span>{utcClock} UTC</span>
                {overview && (
                  <>
                    <span>·</span>
                    <span>{overview.activeMissionId}</span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                className="rounded border border-slate-300 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                title="Toggle Dark / Light Theme"
              >
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-sky-600" />}
              </button>

              <button
                type="button"
                onClick={() => setSection('monitoring')}
                className="relative rounded border border-slate-300 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                title="System Alerts"
              >
                <Bell className="h-3.5 w-3.5" />
                {unackCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-sm bg-amber-500 font-mono text-[9px] font-bold text-slate-950">
                    {unackCount}
                  </span>
                )}
              </button>

              {user ? (
                <button
                  type="button"
                  onClick={() => setSection('settings')}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="max-w-[110px] truncate">{user.displayName || user.email}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSection('settings')}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded border border-sky-600/50 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-700 dark:border-cyan-400/50 dark:text-cyan-300"
                >
                  Sign In
                </button>
              )}
            </div>
          </header>

          {/* Active Workspace Module */}
          <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
            {!overview ? (
              <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-8 text-center font-mono text-xs text-slate-500">
                Initializing Lunar Risk Desk telemetry & scientific evidence modules...
              </div>
            ) : (
              <>
                {section === 'overview' && (
                  <MissionOverviewView
                    activeMissionId={overview.activeMissionId}
                    activeScenario={overview.activeScenario}
                    scenarios={overview.scenarios}
                    terrainPlates={overview.terrainPlates}
                    solar={overview.solar}
                    orbitalEvents={overview.orbitalEvents}
                    rover={overview.rover}
                    alerts={overview.alerts}
                    activities={overview.activities}
                    dataSources={overview.dataSources}
                    onSelectScenario={handleSelectScenario}
                    onNavigate={setSection}
                    onRefreshSolar={handleRefreshSolar}
                    onGenerateReport={handleGenerateBrief}
                    onAskLunaPrompt={(p) => setPendingAiPrompt(p)}
                  />
                )}
                {section === 'terrain' && (
                  <LunarTerrainView
                    plates={overview.terrainPlates}
                    onPlatesUpdated={(plates) => setOverview((prev) => (prev ? { ...prev, terrainPlates: plates } : prev))}
                    onNotify={notify}
                  />
                )}
                {section === 'solar' && (
                  <SolarIntelligenceView
                    solar={overview.solar}
                    onRefresh={handleRefreshSolar}
                    refreshing={refreshingSolar}
                    onAskLunaSolar={(p) => {
                      setPendingAiPrompt(p);
                      setSection('luna-ai');
                    }}
                  />
                )}
                {section === 'orbital' && (
                  <OrbitalIntelligenceView
                    events={overview.orbitalEvents}
                    onAskLunaOrbital={(p) => {
                      setPendingAiPrompt(p);
                      setSection('luna-ai');
                    }}
                  />
                )}
                {section === 'rover' && (
                  <RoverOperationsView
                    rover={overview.rover}
                    onRoverUpdated={(rover) => setOverview((prev) => (prev ? { ...prev, rover } : prev))}
                    onNotify={notify}
                  />
                )}
                {section === 'luna-ai' && (
                  <LunaAiView
                    initialPrompt={pendingAiPrompt}
                    onClearInitialPrompt={() => setPendingAiPrompt(undefined)}
                    onNotify={notify}
                  />
                )}
                {section === 'evidence' && <EvidenceExplorerView />}
                {section === 'simulator' && (
                  <MissionSimulatorView
                    scenarios={overview.scenarios}
                    activeScenarioId={overview.activeScenario.id}
                    onSelectScenario={handleSelectScenario}
                  />
                )}
                {section === 'reports' && <MissionReportsView onNotify={notify} />}
                {section === 'knowledge' && <KnowledgeBaseView onNotify={notify} />}
                {section === 'data-sources' && (
                  <DataSourcesView
                    sources={overview.dataSources}
                    onRefreshSolar={handleRefreshSolar}
                    refreshing={refreshingSolar}
                  />
                )}
                {section === 'monitoring' && (
                  <SystemMonitoringView alerts={overview.alerts} onAcknowledgeAlert={handleAcknowledgeAlert} />
                )}
                {section === 'settings' && (
                  <SettingsView
                    user={user}
                    theme={theme}
                    reducedMotion={reducedMotion}
                    onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                    onToggleReducedMotion={() => setReducedMotion((r) => !r)}
                    onSignIn={handleSignIn}
                    onSignOut={handleSignOut}
                  />
                )}
              </>
            )}
          </main>

          <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#07101f]/80 px-6 py-3 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong>Lunar AI · Lunar Risk Desk</strong> — Independent Aerospace Mission Intelligence Workspace
            </div>
            <div className="font-mono text-[10px]">
              Press ⌘K / Ctrl+K for Search · Educational & Research Prototype
            </div>
          </footer>
        </div>
      </div>

      {/* Global Search / Command Palette */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={setSection}
        onSelectAiPrompt={(p) => setPendingAiPrompt(p)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-4 right-4 z-50 max-w-md rounded border px-4 py-2.5 text-xs shadow-lg ${
            toast.tone === 'error'
              ? 'border-rose-500 bg-rose-950 text-rose-100'
              : 'border-cyan-500/60 bg-[#050b16] text-slate-100'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
