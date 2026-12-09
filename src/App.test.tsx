import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import * as soundModule from './utils/sound';

describe('Murph PWA App', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T12:00:00Z'));
    vi.spyOn(soundModule, 'unlockAudio').mockImplementation(() => {});
    vi.spyOn(soundModule, 'playSetCompleteSound').mockImplementation(() => {});
    vi.spyOn(soundModule, 'playWorkoutCompleteSound').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('counts a set (not individual exercises), adjusts reps with rounds, and runs Run 1, Sets, and Run 2', () => {
    render(<App />);

    // Main screen shows Run 1, Exercise Sets, and Run 2 as separate items
    const run1Section = screen.getByRole('region', { name: /run 1/i });
    const setsSection = screen.getByRole('region', { name: /exercise sets/i });
    const run2Section = screen.getByRole('region', { name: /run 2/i });

    expect(within(run1Section).getByRole('button', { name: /start run/i })).toBeInTheDocument();
    expect(within(setsSection).getByRole('button', { name: /start workout/i })).toBeInTheDocument();
    expect(within(run2Section).getByRole('button', { name: /start run/i })).toBeInTheDocument();
    expect(within(setsSection).getByText(/20 rounds • 01:40 \/ set/i)).toBeInTheDocument();

    // Open Settings -> single Time per Set setting & Rounds
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.change(screen.getByLabelText('Total rounds'), { target: { value: '10' } });
    expect(screen.getByText(/10 Pull-ups • 20 Push-ups • 30 Squats/i)).toBeInTheDocument();

    // Set 2 rounds, 30s per set (also test typing '1' then '100' without getting stuck at 5)
    const setSecondsInput = screen.getByLabelText('Set seconds');
    fireEvent.change(setSecondsInput, { target: { value: '' } });
    fireEvent.change(setSecondsInput, { target: { value: '1' } });
    expect(setSecondsInput).toHaveValue('1');
    fireEvent.change(setSecondsInput, { target: { value: '100' } });
    expect(setSecondsInput).toHaveValue('100');

    fireEvent.change(setSecondsInput, { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText('Total rounds'), { target: { value: '2' } });
    expect(screen.getByText(/50 Pull-ups • 100 Push-ups • 150 Squats/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    // Run 1 on main screen
    const r1 = screen.getByRole('region', { name: /run 1/i });
    fireEvent.click(within(r1).getByRole('button', { name: /start run/i }));
    act(() => {
      vi.advanceTimersByTime(65000);
    });
    expect(within(r1).getByText('01:05')).toBeInTheDocument();
    fireEvent.click(within(r1).getByRole('button', { name: /end run/i }));
    expect(within(r1).getByText('Completed')).toBeInTheDocument();

    // Start Workout (Exercise Sets)
    fireEvent.click(screen.getByRole('button', { name: /start workout/i }));
    expect(screen.getByText('Set 1 of 2')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /50 Pull-ups • 100 Push-ups • 150 Squats/i })
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Set time remaining')).toHaveTextContent('00:30');

    // Advance 12s -> Reset Set -> back to 00:30
    act(() => {
      vi.advanceTimersByTime(12000);
    });
    expect(screen.getByLabelText('Set time remaining')).toHaveTextContent('00:18');
    fireEvent.click(screen.getByRole('button', { name: /reset set/i }));
    expect(screen.getByLabelText('Set time remaining')).toHaveTextContent('00:30');
    expect(screen.getByText(/Resets: 1/)).toBeInTheDocument();
    expect(screen.getByText(/Total:/)).toBeInTheDocument();

    // Complete Set 1 (30s) -> chime plays & advances to Set 2 of 2
    act(() => {
      vi.advanceTimersByTime(30000);
    });
    expect(soundModule.playSetCompleteSound).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Set 2 of 2')).toBeInTheDocument();
    expect(screen.getByLabelText('Set time remaining')).toHaveTextContent('00:30');

    // Complete Set 2 (30s) -> workout complete chime & returns to main screen
    act(() => {
      vi.advanceTimersByTime(30000);
    });
    expect(soundModule.playWorkoutCompleteSound).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Sets Completed')).toBeInTheDocument();

    // Run 2 on main screen
    const r2 = screen.getByRole('region', { name: /run 2/i });
    fireEvent.click(within(r2).getByRole('button', { name: /start run/i }));
    act(() => {
      vi.advanceTimersByTime(120000);
    });
    fireEvent.click(within(r2).getByRole('button', { name: /end run/i }));

    expect(screen.getByText(/Murph Complete • Total Time/i)).toBeInTheDocument();
  });
});
