let audioContext: AudioContext | null = null;
let masterVolumePercent = 80;

/**
 * Sets master sound volume percentage (0-100).
 */
export function setSoundVolume(volumePercent: number): void {
  if (!Number.isFinite(volumePercent)) return;
  masterVolumePercent = Math.min(100, Math.max(0, volumePercent));
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioContext) {
    audioContext = new Ctx();
  }
  return audioContext;
}

/**
 * Unlocks Web Audio API on user interaction (required on iOS Safari / mobile browsers).
 */
export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startOffsetSec: number,
  durationSec: number,
  gainPeak = 0.28,
  type: OscillatorType = 'sine'
): void {
  const scaledGain = Math.min(0.95, gainPeak * (masterVolumePercent / 100) * 3);
  if (scaledGain <= 0.0001) return;

  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(scaledGain, now + Math.min(0.015, durationSec * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/**
 * Plays a crisp countdown click for the final seconds of a set.
 */
export function playCountdownClickSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }

  playTone(ctx, 1200, 0, 0.045, 0.16, 'triangle');
}

/**
 * Plays a prominent two-step harmonic chime when an exercise set completes.
 */
export function playSetCompleteSound(): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([160, 80, 160]);
    } catch {
      // Ignore vibration errors
    }
  }

  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }

  playTone(ctx, 587.33, 0, 0.22, 0.42, 'triangle');
  playTone(ctx, 1174.66, 0, 0.22, 0.35, 'sine');
  playTone(ctx, 880, 0.16, 0.45, 0.48, 'triangle');
  playTone(ctx, 1760, 0.16, 0.45, 0.38, 'sine');
}

/**
 * Plays an unmistakable ascending fanfare chord when all sets or the full workout completes.
 */
export function playWorkoutCompleteSound(): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([200, 100, 200, 100, 300]);
    } catch {
      // Ignore vibration errors
    }
  }

  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }

  playTone(ctx, 523.25, 0, 0.18, 0.42, 'triangle');
  playTone(ctx, 659.25, 0.14, 0.18, 0.42, 'triangle');
  playTone(ctx, 783.99, 0.28, 0.18, 0.45, 'triangle');
  playTone(ctx, 523.25, 0.42, 0.65, 0.35, 'sine');
  playTone(ctx, 1046.5, 0.42, 0.65, 0.5, 'triangle');
  playTone(ctx, 1567.98, 0.42, 0.65, 0.38, 'sine');
}
