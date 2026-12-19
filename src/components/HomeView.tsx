import {
  getRepsPerRound,
  type RunSegmentState,
  type SetsSegmentState,
  type WorkoutSettings,
} from '../types/workout';
import { formatDuration } from '../utils/formatTime';
import { CheckCircleIcon, PlayIcon, ResetIcon, StopIcon } from './Icons';

interface HomeViewProps {
  settings: WorkoutSettings;
  run1: RunSegmentState;
  run2: RunSegmentState;
  setsActive: boolean;
  setsResult: SetsSegmentState;
  onStartRun: (which: 1 | 2) => void;
  onEndRun: (which: 1 | 2) => void;
  onResetRun: (which: 1 | 2) => void;
  onOpenWorkout: () => void;
  onStartWorkout: () => void;
  onResetAll: () => void;
}

function RunCard({
  label,
  subtitle,
  run,
  onStart,
  onEnd,
  onReset,
}: {
  label: string;
  subtitle: string;
  run: RunSegmentState;
  onStart: () => void;
  onEnd: () => void;
  onReset: () => void;
}) {
  return (
    <section className="m3-card" aria-label={label}>
      <div className="segment-header">
        <div>
          <h2 className="section-title">{label}</h2>
          <p className="section-subtitle" style={{ marginBottom: 0 }}>
            {subtitle}
          </p>
        </div>
        <div className="segment-time">
          {formatDuration(run.elapsedMs, 'stopwatch')}
        </div>
      </div>

      <div className="segment-actions">
        {run.status === 'idle' && (
          <button
            type="button"
            className="m3-btn m3-btn-filled m3-btn-lg"
            onClick={onStart}
          >
            <PlayIcon />
            Start Run
          </button>
        )}

        {run.status === 'running' && (
          <button
            type="button"
            className="m3-btn m3-btn-filled m3-btn-lg"
            onClick={onEnd}
          >
            <StopIcon />
            End Run
          </button>
        )}

        {run.status === 'done' && (
          <div className="segment-done-row">
            <span className="done-badge">
              <CheckCircleIcon size={18} />
              Completed
            </span>
            <button
              type="button"
              className="m3-btn m3-btn-tonal"
              onClick={onReset}
            >
              <ResetIcon size={18} />
              Reset
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export function HomeView({
  settings,
  run1,
  run2,
  setsActive,
  setsResult,
  onStartRun,
  onEndRun,
  onResetRun,
  onOpenWorkout,
  onStartWorkout,
  onResetAll,
}: HomeViewProps) {
  const pullupReps = getRepsPerRound('pullup', settings.totalRounds);
  const pushupReps = getRepsPerRound('pushup', settings.totalRounds);
  const squatReps = getRepsPerRound('squat', settings.totalRounds);

  const anyProgress =
    run1.status !== 'idle' ||
    setsActive ||
    setsResult.status !== 'idle' ||
    run2.status !== 'idle';

  const allComplete =
    run1.status === 'done' &&
    setsResult.status === 'done' &&
    run2.status === 'done';

  const totalMs =
    (run1.status === 'done' ? run1.elapsedMs : 0) +
    (setsResult.status === 'done' ? setsResult.durationMs : 0) +
    (run2.status === 'done' ? run2.elapsedMs : 0);

  return (
    <>
      <RunCard
        label="Run 1 • 1 Mile"
        subtitle="Opening mile"
        run={run1}
        onStart={() => onStartRun(1)}
        onEnd={() => onEndRun(1)}
        onReset={() => onResetRun(1)}
      />

      <section
        className="m3-card-elevated m3-card-clickable"
        aria-label="Exercise Sets"
        onClick={onOpenWorkout}
      >
        <div className="segment-header">
          <div>
            <h2 className="section-title">Exercise Sets</h2>
            <p className="section-subtitle" style={{ marginBottom: 0 }}>
              {settings.totalRounds} rounds •{' '}
              {formatDuration(settings.setSeconds * 1000, 'stopwatch')} / set
            </p>
          </div>
          {setsResult.status === 'done' && (
            <div className="segment-time">
              {formatDuration(setsResult.durationMs, 'stopwatch')}
            </div>
          )}
        </div>

        <div className="set-chips-row">
          <span className="phase-chip">{pullupReps} Pull-ups</span>
          <span className="phase-chip">{pushupReps} Push-ups</span>
          <span className="phase-chip">{squatReps} Squats</span>
        </div>

        <div className="segment-actions">
          <button
            type="button"
            className="m3-btn m3-btn-filled m3-btn-lg"
            onClick={(e) => {
              e.stopPropagation();
              onStartWorkout();
            }}
          >
            <PlayIcon />
            {setsActive
              ? 'Resume Workout'
              : setsResult.status === 'done'
                ? 'Restart Workout'
                : 'Start Workout'}
          </button>

          {setsResult.status === 'done' && (
            <div className="segment-done-row" style={{ marginTop: 8 }}>
              <span className="done-badge">
                <CheckCircleIcon size={18} />
                Sets Completed
              </span>
              {setsResult.resetsCount > 0 && (
                <span className="setting-hint">
                  Resets: {setsResult.resetsCount}
                </span>
              )}
            </div>
          )}
        </div>
      </section>

      <RunCard
        label="Run 2 • 1 Mile"
        subtitle="Closing mile"
        run={run2}
        onStart={() => onStartRun(2)}
        onEnd={() => onEndRun(2)}
        onReset={() => onResetRun(2)}
      />

      {anyProgress && (
        <section className="m3-card total-bar" aria-label="Workout total">
          <div>
            <div className="summary-stat-label">
              {allComplete ? 'Murph Complete • Total Time' : 'Elapsed Total'}
            </div>
            <div className="summary-stat-value">
              {formatDuration(totalMs, 'stopwatch')}
            </div>
          </div>
          <button
            type="button"
            className="m3-btn m3-btn-outlined"
            onClick={onResetAll}
          >
            <ResetIcon size={18} />
            Reset All
          </button>
        </section>
      )}
    </>
  );
}
