import type { User } from 'firebase/auth';
import { LogOut, Moon, Settings as SettingsIcon, Shield, Sun } from 'lucide-react';
import { getAccessToken } from '../../lib/firebase.ts';

interface SettingsViewProps {
  user: User | null;
  theme: 'dark' | 'light';
  reducedMotion: boolean;
  onToggleTheme: () => void;
  onToggleReducedMotion: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function SettingsView({
  user,
  theme,
  reducedMotion,
  onToggleTheme,
  onToggleReducedMotion,
  onSignIn,
  onSignOut,
}: SettingsViewProps) {
  const driveTokenActive = Boolean(getAccessToken());

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div className="flex items-center gap-2">
          <SettingsIcon className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
          <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            Workspace Settings & Authentication
          </h1>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Manage Google account sign-in, Google Drive OAuth permissions, visual theme, and accessibility preferences.
        </p>
      </div>

      {/* Google Sign-In & Drive Session */}
      <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-5 space-y-4">
        <div className="flex items-center gap-2 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Shield className="h-4 w-4 text-emerald-500" />
          <span>Operator Account & Google Drive OAuth</span>
        </div>

        {user ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-3.5">
            <div className="flex items-center gap-3">
              {user.photoURL && (
                <img src={user.photoURL} alt={user.displayName || 'User'} className="h-10 w-10 rounded-full border border-slate-300" />
              )}
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{user.displayName || 'Signed-in Operator'}</div>
                <div className="font-mono text-xs text-slate-500">{user.email}</div>
                <div className="mt-0.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                  Drive OAuth Session: {driveTokenActive ? 'ACTIVE IN MEMORY (drive.readonly, drive.file)' : 'RE-AUTH REQUIRED FOR DRIVE'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!driveTokenActive && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="rounded border border-sky-600 px-3 py-1.5 text-xs font-medium text-sky-700 dark:text-cyan-400"
                >
                  Re-authorize Drive
                </button>
              )}
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Sign in with Google to sync workspace preferences and enable Google Drive document import and report export. Access tokens are held strictly in browser memory.
            </p>
            <button type="button" onClick={onSignIn} className="gsi-material-button">
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">Sign in with Google</span>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Display & Accessibility */}
      <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-5 space-y-4">
        <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">Display & Accessibility</div>
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <div className="text-xs font-medium text-slate-900 dark:text-slate-100">Observatory Color Theme</div>
            <div className="text-[11px] text-slate-500">Switch between Lunar Telemetry Dark and Crisp Light mode.</div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-sky-600" />}
            {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-900 dark:text-slate-100">Reduced Motion Mode</div>
            <div className="text-[11px] text-slate-500">Minimize UI transitions for high-clarity telemetry reading.</div>
          </div>
          <button
            type="button"
            onClick={onToggleReducedMotion}
            className={`rounded border px-3 py-1.5 font-mono text-xs ${
              reducedMotion ? 'border-cyan-500 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300' : 'border-slate-300 dark:border-slate-700'
            }`}
          >
            {reducedMotion ? 'ENABLED' : 'STANDARD'}
          </button>
        </div>
      </div>

      {/* ESP32 Hardware Bridge Reference */}
      <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-5 space-y-2">
        <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
          ESP32 Tabletop Rover Wi-Fi Telemetry Bridge Contract
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Physical ESP32 hardware on the same network can stream ultrasonic & motor state frames directly to:
        </p>
        <pre className="overflow-x-auto rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050b16] p-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
{`POST /api/v1/rover/telemetry
Content-Type: application/json

{
  "deviceId": "ESP32-LRD-ROVER-01",
  "distanceCm": 24.6,
  "movementState": "IDLE",
  "connectionMode": "WIFI_BRIDGE",
  "batteryVoltage": 7.42
}`}
        </pre>
      </div>
    </div>
  );
}
