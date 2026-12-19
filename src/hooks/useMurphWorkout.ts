import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  type RunSegmentState,
  type SetsSegmentState,
  type WorkoutSettings,
} from '../types/workout';
import {
  playCountdownClickSound,
  playSetCompleteSound,
  playWorkoutCompleteSound,
  setSoundVolume,
  unlockAudio,
} from '../utils/sound';

const SETTINGS_STORAGE_KEY = 'murph_timer_settings_v3';

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function loadSettings(): WorkoutSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<WorkoutSettings>;
    return {
      setSeconds: clampInt(parsed.setSeconds, 5, 1800, DEFAULT_SETTINGS.setSeconds),
      totalRounds: clampInt(parsed.totalRounds, 1, 100, DEFAULT_SETTINGS.totalRounds),
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_SETTINGS.soundEnabled,
      soundVolume: clampInt(parsed.soundVolume, 0, 100, DEFAULT_SETTINGS.soundVolume),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function useMurphWorkout() {
  const [settings, setSettings] = useState<WorkoutSettings>(loadSettings);
  const [setsActive, setSetsActive] = useState(false);

  const [run1, setRun1] = useState<RunSegmentState>({ status: 'idle', elapsedMs: 0 });
  const [run2, setRun2] = useState<RunSegmentState>({ status: 'idle', elapsedMs: 0 });
  const [setsResult, setSetsResult] = useState<SetsSegmentState>({
    status: 'idle',
    durationMs: 0,
    resetsCount: 0,
  });

  const run1StartRef = useRef<number | null>(null);
  const run2StartRef = useRef<number | null>(null);

  // Active sets state (one combined timer per round/set)
  const [currentRound, setCurrentRound] = useState(1);
  const [setRemainingMs, setSetRemainingMs] = useState(
    DEFAULT_SETTINGS.setSeconds * 1000
  );
  const [setsElapsedMs, setSetsElapsedMs] = useState(0);
  const [setsPaused, setSetsPaused] = useState(false);
  const [resetsCount, setResetsCount] = useState(0);

  const setEndTimeRef = useRef<number | null>(null);
  const setsStartTimeRef = useRef<number | null>(null);
  const lastCountdownSecondRef = useRef<number | null>(null);
  const currentRoundRef = useRef(currentRound);
  const settingsRef = useRef(settings);
  const resetsCountRef = useRef(resetsCount);

  useEffect(() => {
    currentRoundRef.current = currentRound;
    settingsRef.current = settings;
    resetsCountRef.current = resetsCount;
  }, [currentRound, settings, resetsCount]);

  useEffect(() => {
    setSoundVolume(settings.soundVolume);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<WorkoutSettings>) => {
    setSettings((prev) => ({
      setSeconds: clampInt(patch.setSeconds ?? prev.setSeconds, 5, 1800, prev.setSeconds),
      totalRounds: clampInt(patch.totalRounds ?? prev.totalRounds, 1, 100, prev.totalRounds),
      soundEnabled: patch.soundEnabled ?? prev.soundEnabled,
      soundVolume: clampInt(patch.soundVolume ?? prev.soundVolume, 0, 100, prev.soundVolume),
    }));
  }, []);

  const startRun = useCallback((which: 1 | 2) => {
    unlockAudio();
    const now = Date.now();
    if (which === 1) {
      run1StartRef.current = now;
      setRun1({ status: 'running', elapsedMs: 0 });
    } else {
      run2StartRef.current = now;
      setRun2({ status: 'running', elapsedMs: 0 });
    }
  }, []);

  const endRun = useCallback((which: 1 | 2) => {
    unlockAudio();
    const now = Date.now();
    if (which === 1) {
      const elapsed = run1StartRef.current !== null ? now - run1StartRef.current : 0;
      run1StartRef.current = null;
      setRun1({ status: 'done', elapsedMs: elapsed });
    } else {
      const elapsed = run2StartRef.current !== null ? now - run2StartRef.current : 0;
      run2StartRef.current = null;
      setRun2({ status: 'done', elapsedMs: elapsed });
      if (settingsRef.current.soundEnabled) {
        playWorkoutCompleteSound();
      }
    }
  }, []);

  const resetRun = useCallback((which: 1 | 2) => {
    if (which === 1) {
      run1StartRef.current = null;
      setRun1({ status: 'idle', elapsedMs: 0 });
    } else {
      run2StartRef.current = null;
      setRun2({ status: 'idle', elapsedMs: 0 });
    }
  }, []);

  const startSets = useCallback(() => {
    unlockAudio();
    const now = Date.now();
    const durationMs = settingsRef.current.setSeconds * 1000;
    currentRoundRef.current = 1;
    resetsCountRef.current = 0;

    setCurrentRound(1);
    setResetsCount(0);
    setSetRemainingMs(durationMs);
    setSetsElapsedMs(0);
    setSetsPaused(false);
    lastCountdownSecondRef.current = null;
    setsStartTimeRef.current = now;
    setEndTimeRef.current = now + durationMs;
    setSetsActive(true);
  }, []);

  const advanceToNextSet = useCallback((now: number, fromTimerCompletion: boolean) => {
    const activeSettings = settingsRef.current;
    lastCountdownSecondRef.current = null;

    if (currentRoundRef.current >= activeSettings.totalRounds) {
      if (activeSettings.soundEnabled) {
        playWorkoutCompleteSound();
      }
      const durationMs =
        setsStartTimeRef.current !== null ? now - setsStartTimeRef.current : 0;
      setEndTimeRef.current = null;
      setSetsPaused(false);
      setSetsActive(false);
      setSetsResult({
        status: 'done',
        durationMs,
        resetsCount: resetsCountRef.current,
      });
      return;
    }

    if (fromTimerCompletion && activeSettings.soundEnabled) {
      playSetCompleteSound();
    }

    const nextRound = currentRoundRef.current + 1;
    const nextDuration = activeSettings.setSeconds * 1000;
    currentRoundRef.current = nextRound;
    setCurrentRound(nextRound);
    setSetRemainingMs(nextDuration);
    setEndTimeRef.current = now + nextDuration;
  }, []);

  const resetSet = useCallback(() => {
    unlockAudio();
    lastCountdownSecondRef.current = null;
    const fullDuration = settingsRef.current.setSeconds * 1000;
    setSetRemainingMs(fullDuration);
    setResetsCount((c) => {
      const next = c + 1;
      resetsCountRef.current = next;
      return next;
    });
    if (!setsPaused) {
      setEndTimeRef.current = Date.now() + fullDuration;
    } else {
      setEndTimeRef.current = null;
    }
  }, [setsPaused]);

  const togglePauseSets = useCallback(() => {
    unlockAudio();
    setSetsPaused((prevPaused) => {
      if (prevPaused) {
        setEndTimeRef.current = Date.now() + setRemainingMs;
        return false;
      } else {
        if (setEndTimeRef.current !== null) {
          setSetRemainingMs(Math.max(0, setEndTimeRef.current - Date.now()));
        }
        setEndTimeRef.current = null;
        return true;
      }
    });
  }, [setRemainingMs]);

  const skipSet = useCallback(() => {
    unlockAudio();
    advanceToNextSet(Date.now(), false);
    if (setsPaused) {
      setSetsPaused(false);
    }
  }, [advanceToNextSet, setsPaused]);

  const cancelSets = useCallback(() => {
    setEndTimeRef.current = null;
    lastCountdownSecondRef.current = null;
    setSetsPaused(false);
    setSetsActive(false);
  }, []);

  const resetAll = useCallback(() => {
    run1StartRef.current = null;
    run2StartRef.current = null;
    setEndTimeRef.current = null;
    lastCountdownSecondRef.current = null;
    setSetsPaused(false);
    setSetsActive(false);
    setRun1({ status: 'idle', elapsedMs: 0 });
    setRun2({ status: 'idle', elapsedMs: 0 });
    setSetsResult({ status: 'idle', durationMs: 0, resetsCount: 0 });
  }, []);

  // Run 1 tick
  useEffect(() => {
    if (run1.status !== 'running') return;
    const tick = () => {
      if (run1StartRef.current !== null) {
        setRun1({ status: 'running', elapsedMs: Date.now() - run1StartRef.current });
      }
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [run1.status]);

  // Run 2 tick
  useEffect(() => {
    if (run2.status !== 'running') return;
    const tick = () => {
      if (run2StartRef.current !== null) {
        setRun2({ status: 'running', elapsedMs: Date.now() - run2StartRef.current });
      }
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [run2.status]);

  // Sets countdown tick
  useEffect(() => {
    if (!setsActive || setsPaused) return;
    const tick = () => {
      if (setEndTimeRef.current === null) return;
      const now = Date.now();
      if (setsStartTimeRef.current !== null) {
        setSetsElapsedMs(now - setsStartTimeRef.current);
      }
      const remaining = setEndTimeRef.current - now;
      if (remaining <= 0) {
        advanceToNextSet(now, true);
      } else {
        const remainingSec = Math.ceil(remaining / 1000);
        if (remainingSec <= 5 && remainingSec !== lastCountdownSecondRef.current) {
          lastCountdownSecondRef.current = remainingSec;
          if (settingsRef.current.soundEnabled) {
            playCountdownClickSound();
          }
        }
        setSetRemainingMs(remaining);
      }
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [setsActive, setsPaused, advanceToNextSet]);

  const workoutElapsedMs =
    (run1.status === 'done' ? run1.elapsedMs : 0) + setsElapsedMs;

  return {
    settings,
    updateSettings,
    setsActive,
    run1,
    run2,
    setsResult,
    currentRound,
    setRemainingMs,
    workoutElapsedMs,
    setsPaused,
    resetsCount,
    startRun,
    endRun,
    resetRun,
    startSets,
    resetSet,
    togglePauseSets,
    skipSet,
    cancelSets,
    resetAll,
  };
}
