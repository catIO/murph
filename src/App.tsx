import { useEffect, useState } from 'react';
import { HomeView } from './components/HomeView';
import {
  SettingsIcon,
  SunMoonIcon,
  TimerIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './components/Icons';
import { SetsView } from './components/SetsView';
import { SettingsView } from './components/SettingsView';
import { useMurphWorkout } from './hooks/useMurphWorkout';
import { useWakeLock } from './hooks/useWakeLock';

type ThemeMode = 'system' | 'light' | 'dark';

export function App() {
  const workout = useMurphWorkout();
  const [theme, setTheme] = useState<ThemeMode>('system');
  const [showSettings, setShowSettings] = useState(false);

  const isActiveWorkout =
    workout.setsActive ||
    workout.run1.status === 'running' ||
    workout.run2.status === 'running';

  useWakeLock(isActiveWorkout);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', theme);
    }
  }, [theme]);

  const cycleTheme = () => {
    setTheme((prev) => {
      if (prev === 'system') return 'dark';
      if (prev === 'dark') return 'light';
      return 'system';
    });
  };

  return (
    <div className="app-shell">
      <header className="top-app-bar">
        <div className="top-app-bar-inner">
          <div className="app-title-group">
            <div className="app-logo-badge">
              <TimerIcon size={20} />
            </div>
            <h1 className="app-title">Murph</h1>
          </div>

          <div className="top-actions">
            <button
              type="button"
              className="m3-icon-btn"
              aria-label={
                workout.settings.soundEnabled ? 'Mute timer sound' : 'Unmute timer sound'
              }
              title={
                workout.settings.soundEnabled ? 'Sound on' : 'Sound muted'
              }
              onClick={() =>
                workout.updateSettings({
                  soundEnabled: !workout.settings.soundEnabled,
                })
              }
            >
              {workout.settings.soundEnabled ? <VolumeOnIcon /> : <VolumeOffIcon />}
            </button>

            <button
              type="button"
              className="m3-icon-btn"
              aria-label={`Theme: ${theme}. Tap to switch`}
              title={`Theme: ${theme}`}
              onClick={cycleTheme}
            >
              <SunMoonIcon />
            </button>

            {!workout.setsActive && (
              <button
                type="button"
                className="m3-icon-btn"
                aria-label="Settings"
                title="Settings"
                onClick={() => setShowSettings((prev) => !prev)}
              >
                <SettingsIcon />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="main-content">
        {workout.setsActive ? (
          <SetsView
            settings={workout.settings}
            currentRound={workout.currentRound}
            setRemainingMs={workout.setRemainingMs}
            workoutElapsedMs={workout.workoutElapsedMs}
            paused={workout.setsPaused}
            resetsCount={workout.resetsCount}
            onResetSet={workout.resetSet}
            onTogglePause={workout.togglePauseSets}
            onSkipSet={workout.skipSet}
            onCancel={workout.cancelSets}
          />
        ) : showSettings ? (
          <SettingsView
            settings={workout.settings}
            onUpdateSettings={workout.updateSettings}
            onClose={() => setShowSettings(false)}
          />
        ) : (
          <HomeView
            settings={workout.settings}
            run1={workout.run1}
            run2={workout.run2}
            setsResult={workout.setsResult}
            onStartRun={workout.startRun}
            onEndRun={workout.endRun}
            onResetRun={workout.resetRun}
            onStartWorkout={workout.startSets}
            onResetAll={workout.resetAll}
          />
        )}
      </main>
    </div>
  );
}

export default App;
