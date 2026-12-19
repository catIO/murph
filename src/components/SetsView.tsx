import { getRepsPerRound, type WorkoutSettings } from '../types/workout';
import { formatDuration } from '../utils/formatTime';
import { ArrowBackIcon, PauseIcon, PlayIcon, ResetIcon, SkipIcon } from './Icons';

interface SetsViewProps {
  started: boolean;
  showBack?: boolean;
  settings: WorkoutSettings;
  currentRound: number;
  setRemainingMs: number;
  workoutElapsedMs: number;
  paused: boolean;
  resetsCount: number;
  onStartWorkout: () => void;
  onBack: () => void;
  onResetSet: () => void;
  onTogglePause: () => void;
  onSkipSet: () => void;
  onCancel: () => void;
}

export function SetsView({
  started,
  showBack = false,
  settings,
  currentRound,
  setRemainingMs,
  workoutElapsedMs,
  paused,
  resetsCount,
  onStartWorkout,
  onBack,
  onResetSet,
  onTogglePause,
  onSkipSet,
  onCancel,
}: SetsViewProps) {
  const totalSetMs = settings.setSeconds * 1000;
  const setProgressPct =
    totalSetMs > 0 ? Math.max(0, Math.min(100, (setRemainingMs / totalSetMs) * 100)) : 0;

  const pullupReps = getRepsPerRound('pullup', settings.totalRounds);
  const pushupReps = getRepsPerRound('pushup', settings.totalRounds);
  const squatReps = getRepsPerRound('squat', settings.totalRounds);

  const nextLabel =
    currentRound < settings.totalRounds
      ? `Set ${currentRound + 1} (${formatDuration(totalSetMs, 'stopwatch')})`
      : 'Done (Return to Home)';

  return (
    <>
      {!started && showBack && (
        <div className="settings-nav-row">
          <button
            type="button"
            className="m3-btn m3-btn-text"
            onClick={onBack}
          >
            <ArrowBackIcon size={20} />
            Back
          </button>
        </div>
      )}

      <section className="m3-card-elevated timer-hero" aria-live="polite">
        <span className="phase-chip">
          Set {currentRound} of {settings.totalRounds}
        </span>

        <h2 className="exercise-name-hero">
          {pullupReps} Pull-ups • {pushupReps} Push-ups • {squatReps} Squats
        </h2>
        <p className="exercise-reps-label">
          {!started
            ? 'Ready to start'
            : paused
              ? 'Paused'
              : 'Complete set before timer ends'}
        </p>

        <div className="timer-digits" aria-label="Set time remaining">
          {formatDuration(setRemainingMs, 'countdown')}
        </div>

        <div
          className="m3-progress-track"
          role="progressbar"
          aria-valuenow={Math.round(setProgressPct)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Set progress"
        >
          <div
            className="m3-progress-fill"
            style={{ width: `${setProgressPct}%` }}
          />
        </div>
      </section>

      <div className="next-up-banner">
        <span>Up next: <strong>{nextLabel}</strong></span>
        <span>
          Total: <strong>{formatDuration(workoutElapsedMs, 'stopwatch')}</strong>
          {resetsCount > 0 ? ` • Resets: ${resetsCount}` : ''}
        </span>
      </div>

      <div className="action-stack">
        {!started ? (
          <button
            type="button"
            className="m3-btn m3-btn-filled m3-btn-lg"
            onClick={onStartWorkout}
          >
            <PlayIcon />
            Start Workout
          </button>
        ) : (
          <>
            <button
              type="button"
              className="m3-btn m3-btn-tonal m3-btn-lg"
              onClick={onResetSet}
            >
              <ResetIcon />
              Reset Set
            </button>

            <div className="action-row">
              <button
                type="button"
                className="m3-btn m3-btn-outlined"
                onClick={onTogglePause}
              >
                {paused ? <PlayIcon /> : <PauseIcon />}
                {paused ? 'Resume' : 'Pause'}
              </button>

              <button
                type="button"
                className="m3-btn m3-btn-outlined"
                onClick={onSkipSet}
              >
                <SkipIcon />
                Next Set
              </button>
            </div>

            <button
              type="button"
              className="m3-btn m3-btn-danger-text"
              onClick={onCancel}
            >
              Cancel Sets
            </button>
          </>
        )}
      </div>
    </>
  );
}
