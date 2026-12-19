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
const WORKOUT_STATE_STORAGE_KEY = 'murph_workout_state_v1';

interface PersistedWorkoutState {
  setsActive: boolean;
  currentRound: number;
  setsPaused: boolean;
  setRemainingMs: number;
  setsElapsedMs: number;
  resetsCount: number;
  setEndTimeMs: number | null;
  setsStartTimeMs: number | null;
  setsResult: SetsSegmentState;
  run1: RunSegmentState;
  run2: RunSegmentState;
  run1StartMs: number | null;
  run2StartMs: number | null;
}

interface InitialWorkoutState {
  setsActive: boolean;
  currentRound: number;
  setsPaused: boolean;
  setRemainingMs: number;
  setsElapsedMs: number;
  resetsCount: number;
  setEndTimeMs: number | null;
  setsStartTimeMs: number | null;
  setsResult: SetsSegmentState;
  run1: RunSegmentState;
  run2: RunSegmentState;
  run1StartMs: number | null;
  run2StartMs: number | null;
}

function getDefaultWorkoutState(settings: WorkoutSettings): InitialWorkoutState {
  return {
    setsActive: false,
    currentRound: 1,
    setsPaused: false,
    setRemainingMs: settings.setSeconds * 1000,
    setsElapsedMs: 0,
    resetsCount: 0,
    setEndTimeMs: null,
    setsStartTimeMs: null,
    setsResult: { status: 'idle', durationMs: 0, resetsCount: 0 },
    run1: { status: 'idle', elapsedMs: 0 },
    run2: { status: 'idle', elapsedMs: 0 },
    run1StartMs: null,
    run2StartMs: null,
  };
}

function loadWorkoutState(settings: WorkoutSettings): InitialWorkoutState {
  const fallback = getDefaultWorkoutState(settings);
  try {
    const raw = localStorage.getItem(WORKOUT_STATE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedWorkoutState>;
    const now = Date.now();
    const setDurationMs = settings.setSeconds * 1000;

    let setsActive = Boolean(parsed.setsActive);
    let currentRound = clampInt(parsed.currentRound, 1, settings.totalRounds, 1);
    let setsPaused = Boolean(parsed.setsPaused);
    let setRemainingMs =
      typeof parsed.setRemainingMs === 'number' && Number.isFinite(parsed.setRemainingMs)
        ? Math.max(0, parsed.setRemainingMs)
        : setDurationMs;
    let setsElapsedMs =
      typeof parsed.setsElapsedMs === 'number' && Number.isFinite(parsed.setsElapsedMs)
        ? Math.max(0, parsed.setsElapsedMs)
        : 0;
    const resetsCount = clampInt(parsed.resetsCount, 0, 10000, 0);
    let setEndTimeMs =
      typeof parsed.setEndTimeMs === 'number' && Number.isFinite(parsed.setEndTimeMs)
        ? parsed.setEndTimeMs
        : null;
    const setsStartTimeMs =
      typeof parsed.setsStartTimeMs === 'number' && Number.isFinite(parsed.setsStartTimeMs)
        ? parsed.setsStartTimeMs
        : null;

    let setsResult: SetsSegmentState =
      parsed.setsResult &&
      (parsed.setsResult.status === 'idle' || parsed.setsResult.status === 'done')
        ? {
            status: parsed.setsResult.status,
            durationMs: Math.max(0, Number(parsed.setsResult.durationMs) || 0),
            resetsCount: clampInt(parsed.setsResult.resetsCount, 0, 10000, 0),
          }
        : fallback.setsResult;

    if (setsActive) {
      if (!setsPaused && setEndTimeMs !== null) {
        if (setEndTimeMs > now) {
          setRemainingMs = setEndTimeMs - now;
          if (setsStartTimeMs !== null) {
            setsElapsedMs = Math.max(0, now - setsStartTimeMs);
          }
        } else {
          const overdueMs = now - setEndTimeMs;
          const extraRounds = 1 + Math.floor(overdueMs / setDurationMs);
          const nextRound = currentRound + extraRounds;
          if (nextRound > settings.totalRounds) {
            const finishMs = setEndTimeMs + (settings.totalRounds - currentRound) * setDurationMs;
            setsActive = false;
            setsPaused = false;
            setEndTimeMs = null;
            setsResult = {
              status: 'done',
              durationMs: setsStartTimeMs !== null ? Math.max(0, finishMs - setsStartTimeMs) : setsElapsedMs,
              resetsCount,
            };
          } else {
            currentRound = nextRound;
            setEndTimeMs = setEndTimeMs + extraRounds * setDurationMs;
            setRemainingMs = Math.max(0, setEndTimeMs - now);
            if (setsStartTimeMs !== null) {
              setsElapsedMs = Math.max(0, now - setsStartTimeMs);
            }
          }
        }
      }
    }

    const parseRun = (
      run: Partial<RunSegmentState> | undefined,
      startMs: unknown
    ): { state: RunSegmentState; startMs: number | null } => {
      const validStart =
        typeof startMs === 'number' && Number.isFinite(startMs) ? startMs : null;
      if (run?.status === 'running' && validStart !== null) {
        return {
          state: { status: 'running', elapsedMs: Math.max(0, now - validStart) },
          startMs: validStart,
        };
      }
      if (run?.status === 'done') {
        return {
          state: { status: 'done', elapsedMs: Math.max(0, Number(run.elapsedMs) || 0) },
          startMs: null,
        };
      }
      return { state: { status: 'idle', elapsedMs: 0 }, startMs: null };
    };

    const parsedRun1 = parseRun(parsed.run1, parsed.run1StartMs);
    const parsedRun2 = parseRun(parsed.run2, parsed.run2StartMs);

    return {
      setsActive,
      currentRound,
      setsPaused,
      setRemainingMs,
      setsElapsedMs,
      resetsCount,
      setEndTimeMs,
      setsStartTimeMs,
      setsResult,
      run1: parsedRun1.state,
      run2: parsedRun2.state,
      run1StartMs: parsedRun1.startMs,
      run2StartMs: parsedRun2.startMs,
    };
  } catch {
    return fallback;
  }
}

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
  const [initial] = useState<InitialWorkoutState>(() => loadWorkoutState(settings));

  const [setsActive, setSetsActive] = useState(initial.setsActive);

  const [run1, setRun1] = useState<RunSegmentState>(initial.run1);
  const [run2, setRun2] = useState<RunSegmentState>(initial.run2);
  const [setsResult, setSetsResult] = useState<SetsSegmentState>(initial.setsResult);

  const run1StartRef = useRef<number | null>(initial.run1StartMs);
  const run2StartRef = useRef<number | null>(initial.run2StartMs);

  // Active sets state (one combined timer per round/set)
  const [currentRound, setCurrentRound] = useState(initial.currentRound);
  const [setRemainingMs, setSetRemainingMs] = useState(initial.setRemainingMs);
  const [setsElapsedMs, setSetsElapsedMs] = useState(initial.setsElapsedMs);
  const [setsPaused, setSetsPaused] = useState(initial.setsPaused);
  const [resetsCount, setResetsCount] = useState(initial.resetsCount);

  const setEndTimeRef = useRef<number | null>(initial.setEndTimeMs);
  const setsStartTimeRef = useRef<number | null>(initial.setsStartTimeMs);
  const lastCountdownSecondRef = useRef<number | null>(null);
  const currentRoundRef = useRef(currentRound);
  const settingsRef = useRef(settings);
  const resetsCountRef = useRef(resetsCount);
  const setRemainingMsRef = useRef(setRemainingMs);
  const setsElapsedMsRef = useRef(setsElapsedMs);
  const run1Ref = useRef(run1);
  const run2Ref = useRef(run2);

  useEffect(() => {
    currentRoundRef.current = currentRound;
    settingsRef.current = settings;
    resetsCountRef.current = resetsCount;
    setRemainingMsRef.current = setRemainingMs;
    setsElapsedMsRef.current = setsElapsedMs;
    run1Ref.current = run1;
    run2Ref.current = run2;
  }, [currentRound, settings, resetsCount, setRemainingMs, setsElapsedMs, run1, run2]);

  useEffect(() => {
    setSoundVolume(settings.soundVolume);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      const payload: PersistedWorkoutState = {
        setsActive,
        currentRound,
        setsPaused,
        setRemainingMs: setRemainingMsRef.current,
        setsElapsedMs: setsElapsedMsRef.current,
        resetsCount,
        setEndTimeMs: setEndTimeRef.current,
        setsStartTimeMs: setsStartTimeRef.current,
        setsResult,
        run1: run1Ref.current,
        run2: run2Ref.current,
        run1StartMs: run1StartRef.current,
        run2StartMs: run2StartRef.current,
      };
      localStorage.setItem(WORKOUT_STATE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }, [
    setsActive,
    currentRound,
    setsPaused,
    resetsCount,
    setsResult,
    run1.status,
    run2.status,
  ]);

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
