export type ExerciseType = 'pullup' | 'pushup' | 'squat';

export type SegmentStatus = 'idle' | 'running' | 'done';

export interface RunSegmentState {
  status: SegmentStatus;
  elapsedMs: number;
}

export interface SetsSegmentState {
  status: 'idle' | 'done';
  durationMs: number;
  resetsCount: number;
}

export interface WorkoutSettings {
  setSeconds: number;
  totalRounds: number;
  soundEnabled: boolean;
  soundVolume: number;
}

export const TOTAL_MURPH_REPS: Record<ExerciseType, number> = {
  pullup: 100,
  pushup: 200,
  squat: 300,
};

/**
 * Automatically adjusts reps per round based on total rounds to target 100/200/300 Murph volume.
 */
export function getRepsPerRound(exercise: ExerciseType, totalRounds: number): number {
  const safeRounds = Math.max(1, totalRounds);
  return Math.max(1, Math.round(TOTAL_MURPH_REPS[exercise] / safeRounds));
}

export const DEFAULT_SETTINGS: WorkoutSettings = {
  setSeconds: 100,
  totalRounds: 20,
  soundEnabled: true,
  soundVolume: 80,
};
