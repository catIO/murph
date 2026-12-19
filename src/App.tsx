import { useCallback, useEffect, useRef, useState } from 'react';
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
type AppRoute = 'home' | 'workout';

function getRouteFromLocation(): AppRoute {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return path === '/workout' ? 'workout' : 'home';
}

export function App() {
  const workout = useMurphWorkout();
  const [theme, setTheme] = useState<ThemeMode>('system');
  const [showSettings, setShowSettings] = useState(false);
  const [showVolumeMenu, setShowVolumeMenu] = useState(false);
  const [route, setRoute] = useState<AppRoute>(getRouteFromLocation);
  const [openedWorkoutFromHome, setOpenedWorkoutFromHome] = useState(false);
  const wasSetsActiveRef = useRef(workout.setsActive);
  const volumeMenuRef = useRef<HTMLDivElement | null>(null);

  const navigate = useCallback((nextRoute: AppRoute) => {
    const targetPath = nextRoute === 'workout' ? '/workout' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    setRoute(nextRoute);
    setShowSettings(false);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(getRouteFromLocation());
      setShowSettings(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!showVolumeMenu) return;
    const onPointerDown = (e: PointerEvent) => {
      if (volumeMenuRef.current && !volumeMenuRef.current.contains(e.target as Node)) {
        setShowVolumeMenu(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowVolumeMenu(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showVolumeMenu]);

  useEffect(() => {
    if (wasSetsActiveRef.current && !workout.setsActive && route === 'workout') {
      navigate('home');
    }
    wasSetsActiveRef.current = workout.setsActive;
  }, [workout.setsActive, route, navigate]);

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

  const handleStartWorkout = useCallback(() => {
    if (!workout.setsActive) {
      workout.startSets();
    }
    navigate('workout');
  }, [workout, navigate]);

  const handleOpenWorkout = useCallback(() => {
    setOpenedWorkoutFromHome(true);
    navigate('workout');
  }, [navigate]);

  const handleBackToHome = useCallback(() => {
    setOpenedWorkoutFromHome(false);
    navigate('home');
  }, [navigate]);

  const handleLogoClick = useCallback(() => {
    setOpenedWorkoutFromHome(false);
    navigate('home');
  }, [navigate]);

  return (
    <div className="app-shell">
      <header className="top-app-bar">
        <div className="top-app-bar-inner">
          <button
            type="button"
            className="app-title-group app-logo-btn"
            aria-label="Go to home"
            onClick={handleLogoClick}
          >
            <div className="app-logo-badge">
              <TimerIcon size={20} />
            </div>
            <h1 className="app-title">Murph</h1>
          </button>

          <div className="top-actions">
            <div className="volume-menu-anchor" ref={volumeMenuRef}>
              <button
                type="button"
                className="m3-icon-btn"
                aria-label="Volume controls"
                aria-expanded={showVolumeMenu}
                title="Volume"
                onClick={() => setShowVolumeMenu((prev) => !prev)}
              >
                {workout.settings.soundEnabled && workout.settings.soundVolume > 0 ? (
                  <VolumeOnIcon />
                ) : (
                  <VolumeOffIcon />
                )}
              </button>

              {showVolumeMenu && (
                <div className="volume-popover" role="dialog" aria-label="Volume controls">
                  <div className="volume-popover-header">
                    <button
                      type="button"
                      className="m3-icon-btn"
                      aria-label={
                        workout.settings.soundEnabled
                          ? 'Mute timer sound'
                          : 'Unmute timer sound'
                      }
                      onClick={() =>
                        workout.updateSettings({
                          soundEnabled: !workout.settings.soundEnabled,
                        })
                      }
                    >
                      {workout.settings.soundEnabled ? (
                        <VolumeOnIcon />
                      ) : (
                        <VolumeOffIcon />
                      )}
                    </button>
                    <span className="volume-popover-value">
                      {workout.settings.soundEnabled
                        ? `${workout.settings.soundVolume}%`
                        : 'Muted'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    className="volume-slider"
                    aria-label="Sound volume"
                    value={workout.settings.soundVolume}
                    onChange={(e) => {
                      const nextVolume = Number.parseInt(e.target.value, 10);
                      workout.updateSettings({
                        soundVolume: nextVolume,
                        soundEnabled: nextVolume > 0,
                      });
                    }}
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              className="m3-icon-btn"
              aria-label={`Theme: ${theme}. Tap to switch`}
              title={`Theme: ${theme}`}
              onClick={cycleTheme}
            >
              <SunMoonIcon />
            </button>

            {!(route === 'workout' && workout.setsActive) && (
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
        {showSettings ? (
          <SettingsView
            settings={workout.settings}
            onUpdateSettings={workout.updateSettings}
            onClose={() => setShowSettings(false)}
          />
        ) : route === 'workout' ? (
          workout.setsActive ? (
            <SetsView
              started
              settings={workout.settings}
              currentRound={workout.currentRound}
              setRemainingMs={workout.setRemainingMs}
              workoutElapsedMs={workout.workoutElapsedMs}
              paused={workout.setsPaused}
              resetsCount={workout.resetsCount}
              onStartWorkout={handleStartWorkout}
              onBack={handleBackToHome}
              onResetSet={workout.resetSet}
              onTogglePause={workout.togglePauseSets}
              onSkipSet={workout.skipSet}
              onCancel={workout.cancelSets}
            />
          ) : (
            <SetsView
              started={false}
              showBack={openedWorkoutFromHome}
              settings={workout.settings}
              currentRound={1}
              setRemainingMs={workout.settings.setSeconds * 1000}
              workoutElapsedMs={
                (workout.run1.status === 'done' ? workout.run1.elapsedMs : 0) +
                (workout.setsResult.status === 'done' ? workout.setsResult.durationMs : 0)
              }
              paused={false}
              resetsCount={0}
              onStartWorkout={handleStartWorkout}
              onBack={handleBackToHome}
              onResetSet={workout.resetSet}
              onTogglePause={workout.togglePauseSets}
              onSkipSet={workout.skipSet}
              onCancel={workout.cancelSets}
            />
          )
        ) : (
          <HomeView
            settings={workout.settings}
            run1={workout.run1}
            run2={workout.run2}
            setsActive={workout.setsActive}
            setsResult={workout.setsResult}
            onStartRun={workout.startRun}
            onEndRun={workout.endRun}
            onResetRun={workout.resetRun}
            onOpenWorkout={handleOpenWorkout}
            onStartWorkout={handleStartWorkout}
            onResetAll={workout.resetAll}
          />
        )}
      </main>
    </div>
  );
}

export default App;
