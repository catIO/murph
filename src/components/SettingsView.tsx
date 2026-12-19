import { useState } from 'react';
import { getRepsPerRound, type WorkoutSettings } from '../types/workout';
import { formatDuration } from '../utils/formatTime';
import { playSetCompleteSound, unlockAudio } from '../utils/sound';
import { ArrowBackIcon, VolumeOnIcon } from './Icons';

interface SettingsViewProps {
  settings: WorkoutSettings;
  onUpdateSettings: (patch: Partial<WorkoutSettings>) => void;
  onClose: () => void;
}

function StepperNumberInput({
  value,
  min,
  max,
  step,
  label,
  decreaseLabel,
  increaseLabel,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  label: string;
  decreaseLabel: string;
  increaseLabel: string;
  onChange: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));

  const commitDraft = () => {
    const parsed = Number.parseInt(draft, 10);
    if (Number.isNaN(parsed)) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    onChange(clamped);
    setDraft(String(clamped));
  };

  const stepBy = (delta: number) => {
    const next = Math.min(max, Math.max(min, value + delta));
    onChange(next);
    setDraft(String(next));
  };

  return (
    <div className="stepper-control">
      <button
        type="button"
        className="stepper-btn"
        aria-label={decreaseLabel}
        onClick={() => stepBy(-step)}
      >
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        className="number-input"
        aria-label={label}
        value={draft}
        onChange={(e) => {
          const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
          setDraft(digitsOnly);
          const parsed = Number.parseInt(digitsOnly, 10);
          if (!Number.isNaN(parsed) && parsed >= min && parsed <= max) {
            onChange(parsed);
          }
        }}
        onBlur={commitDraft}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            commitDraft();
          }
        }}
      />
      <button
        type="button"
        className="stepper-btn"
        aria-label={increaseLabel}
        onClick={() => stepBy(step)}
      >
        +
      </button>
    </div>
  );
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onClose,
}: SettingsViewProps) {
  const pullupReps = getRepsPerRound('pullup', settings.totalRounds);
  const pushupReps = getRepsPerRound('pushup', settings.totalRounds);
  const squatReps = getRepsPerRound('squat', settings.totalRounds);
  const totalWorkoutMs = settings.totalRounds * settings.setSeconds * 1000;

  const handleTestSound = () => {
    unlockAudio();
    playSetCompleteSound();
  };

  return (
    <>
      <div className="settings-nav-row">
        <button
          type="button"
          className="m3-btn m3-btn-text"
          onClick={onClose}
        >
          <ArrowBackIcon size={20} />
          Back
        </button>
      </div>

      <section className="m3-card" aria-labelledby="settings-heading">
        <h2 id="settings-heading" className="section-title">
          Workout Settings
        </h2>
        <p className="section-subtitle">
          Set the time allowed per set. Changing rounds automatically adjusts reps per set to target 100 / 200 / 300.
        </p>

        <div className="setting-list">
          <div className="setting-row">
            <div className="setting-label-group">
              <span className="setting-name">Time per Set</span>
              <span className="setting-hint">
                {formatDuration(settings.setSeconds * 1000, 'stopwatch')} per round
              </span>
            </div>
            <StepperNumberInput
              value={settings.setSeconds}
              min={5}
              max={1800}
              step={5}
              label="Set seconds"
              decreaseLabel="Decrease set seconds"
              increaseLabel="Increase set seconds"
              onChange={(next) => onUpdateSettings({ setSeconds: next })}
            />
          </div>

          <div className="setting-row">
            <div className="setting-label-group">
              <span className="setting-name">Rounds</span>
              <span className="setting-hint">
                {pullupReps} Pull-ups • {pushupReps} Push-ups • {squatReps} Squats
              </span>
            </div>
            <StepperNumberInput
              value={settings.totalRounds}
              min={1}
              max={100}
              step={1}
              label="Total rounds"
              decreaseLabel="Decrease rounds"
              increaseLabel="Increase rounds"
              onChange={(next) => onUpdateSettings({ totalRounds: next })}
            />
          </div>

          <div className="setting-row">
            <div className="setting-label-group">
              <span className="setting-name">Total Workout Time</span>
              <span className="setting-hint">
                {settings.totalRounds} rounds ×{' '}
                {formatDuration(settings.setSeconds * 1000, 'stopwatch')}
              </span>
            </div>
            <div className="segment-time" aria-label="Total workout time">
              {formatDuration(totalWorkoutMs, 'stopwatch')}
            </div>
          </div>
        </div>
      </section>

      <div className="action-stack">
        <button
          type="button"
          className="m3-btn m3-btn-tonal"
          onClick={handleTestSound}
        >
          <VolumeOnIcon size={18} />
          Test Timer Sound
        </button>

        <button
          type="button"
          className="m3-btn m3-btn-filled m3-btn-lg"
          onClick={onClose}
        >
          Done
        </button>
      </div>
    </>
  );
}
