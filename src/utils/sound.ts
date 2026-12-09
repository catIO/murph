let audioContext: AudioContext | null = null;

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
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/**
 * Plays a clear two-tone chime when an exercise set completes.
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

  playTone(ctx, 880, 0, 0.16, 0.3, 'triangle');
  playTone(ctx, 1174.66, 0.14, 0.24, 0.32, 'sine');
}

/**
 * Plays a 3-note ascending chime when all sets or the full workout completes.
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

  playTone(ctx, 659.25, 0, 0.16, 0.28, 'triangle');
  playTone(ctx, 880, 0.15, 0.16, 0.3, 'triangle');
  playTone(ctx, 1318.51, 0.3, 0.35, 0.32, 'sine');
}
