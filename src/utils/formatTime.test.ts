import { describe, expect, it } from 'vitest';
import { formatDuration } from './formatTime';

describe('formatDuration', () => {
  it('formats stopwatch durations using floor', () => {
    expect(formatDuration(0, 'stopwatch')).toBe('00:00');
    expect(formatDuration(950, 'stopwatch')).toBe('00:00');
    expect(formatDuration(65000, 'stopwatch')).toBe('01:05');
    expect(formatDuration(3661000, 'stopwatch')).toBe('1:01:01');
  });

  it('formats countdown durations using ceil', () => {
    expect(formatDuration(0, 'countdown')).toBe('00:00');
    expect(formatDuration(100, 'countdown')).toBe('00:01');
    expect(formatDuration(30000, 'countdown')).toBe('00:30');
    expect(formatDuration(29900, 'countdown')).toBe('00:30');
    expect(formatDuration(29000, 'countdown')).toBe('00:29');
  });
});
