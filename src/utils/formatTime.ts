/**
 * Formats milliseconds as MM:SS (or H:MM:SS if >= 1 hour).
 * For countdowns, rounds up to the nearest second so 00:00 only shows when truly 0.
 */
export function formatDuration(ms: number, mode: 'stopwatch' | 'countdown' = 'stopwatch'): string {
  const clamped = Math.max(0, ms);
  const totalSeconds =
    mode === 'countdown' ? Math.ceil(clamped / 1000) : Math.floor(clamped / 1000);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}
