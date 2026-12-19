import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import * as soundModule from './utils/sound';

describe('Murph PWA App', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState(null, '', '/');
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T12:00:00Z'));
    vi.spyOn(soundModule, 'unlockAudio').mockImplementation(() => {});
    vi.spyOn(soundModule, 'setSoundVolume').mockImplementation(() => {});
    vi.spyOn(soundModule, 'playCountdownClickSound').mockImplementation(() => {});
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
    expect(within(setsSection).getByText(/20 rounds • 01:15 \/ set/i)).toBeInTheDocument();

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

  it('opens the workout screen without starting when clicking the workout module', () => {
    render(<App />);

    const setsSection = screen.getByRole('region', { name: /exercise sets/i });
    fireEvent.click(setsSection);

    expect(window.location.pathname).toBe('/workout');
    expect(screen.getByText('Set 1 of 20')).toBeInTheDocument();
    expect(screen.getByText('Ready to start')).toBeInTheDocument();
    expect(screen.getByLabelText('Set time remaining')).toHaveTextContent('01:15');

    // Timer does not count down until Start Workout is clicked
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByLabelText('Set time remaining')).toHaveTextContent('01:15');

    // Back returns to '/' when opened from home
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(window.location.pathname).toBe('/');
    expect(screen.getByRole('region', { name: /run 1/i })).toBeInTheDocument();
  });

  it('navigates directly to the workout screen via /workout route and logo returns home', () => {
    window.history.pushState(null, '', '/workout');
    render(<App />);

    expect(screen.queryByRole('region', { name: /run 1/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
    expect(screen.getByText('Set 1 of 20')).toBeInTheDocument();
    expect(screen.getByText('Ready to start')).toBeInTheDocument();

    // Starting workout from /workout begins the countdown
    fireEvent.click(screen.getByRole('button', { name: /start workout/i }));
    expect(screen.getByText('Complete set before timer ends')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByLabelText('Set time remaining')).toHaveTextContent('01:10');

    // Clicking the Murph logo returns home without resetting workout total
    fireEvent.click(screen.getByRole('button', { name: 'Go to home' }));
    expect(window.location.pathname).toBe('/');
    expect(screen.getByRole('region', { name: /run 1/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /resume workout/i })).toBeInTheDocument();

    // Returning to workout preserves elapsed total and timer state
    fireEvent.click(screen.getByRole('region', { name: /exercise sets/i }));
    expect(window.location.pathname).toBe('/workout');
    expect(screen.getByText(/Total:/)).toBeInTheDocument();
    expect(screen.getByText('00:05')).toBeInTheDocument();
    expect(screen.getByLabelText('Set time remaining')).toHaveTextContent('01:10');
  });

  it('plays countdown click sounds during the last 5 seconds of a set when sound is enabled', () => {
    localStorage.setItem(
      'murph_timer_settings_v3',
      JSON.stringify({ setSeconds: 10, totalRounds: 2, soundEnabled: true })
    );
    window.history.pushState(null, '', '/workout');
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /start workout/i }));

    // First 4 seconds (10 -> 6s remaining): no countdown clicks
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(soundModule.playCountdownClickSound).not.toHaveBeenCalled();

    // Advance 5 more seconds (5, 4, 3, 2, 1s remaining): 5 clicks
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(soundModule.playCountdownClickSound).toHaveBeenCalledTimes(5);

    // Final 1 second completes the set (plays set complete chime, no extra click)
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(soundModule.playCountdownClickSound).toHaveBeenCalledTimes(5);
    expect(soundModule.playSetCompleteSound).toHaveBeenCalledTimes(1);
  });

  it('adjusts and persists sound volume from the toolbar volume button and shows total workout time in settings', () => {
    render(<App />);

    // Open Settings -> shows Total Workout Time (20 rounds * 75s = 25:00) and no volume slider
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByLabelText('Total workout time')).toHaveTextContent('25:00');
    expect(screen.getByText('20 rounds × 01:15')).toBeInTheDocument();
    expect(screen.queryByLabelText('Sound volume')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Set seconds'), { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText('Total rounds'), { target: { value: '4' } });
    expect(screen.getByLabelText('Total workout time')).toHaveTextContent('02:00');
    expect(screen.getByText('4 rounds × 00:30')).toBeInTheDocument();

    // Open volume controls from toolbar
    fireEvent.click(screen.getByRole('button', { name: 'Volume controls' }));
    const volumeSlider = screen.getByLabelText('Sound volume');
    expect(volumeSlider).toHaveValue('80');
    expect(screen.getByText('80%')).toBeInTheDocument();

    fireEvent.change(volumeSlider, { target: { value: '100' } });
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(soundModule.setSoundVolume).toHaveBeenLastCalledWith(100);

    const saved = JSON.parse(localStorage.getItem('murph_timer_settings_v3') || '{}');
    expect(saved.soundVolume).toBe(100);
  });

  it('persists the current set locally across reloads', () => {
    window.history.pushState(null, '', '/workout');
    const { unmount } = render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /start workout/i }));
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    fireEvent.click(screen.getByRole('button', { name: /next set/i }));
    expect(screen.getByText('Set 2 of 20')).toBeInTheDocument();

    // Simulate page reload on /workout
    unmount();
    render(<App />);

    expect(screen.getByText('Set 2 of 20')).toBeInTheDocument();
    expect(screen.getByText('Complete set before timer ends')).toBeInTheDocument();
    expect(screen.getByLabelText('Set time remaining')).toHaveTextContent('01:15');
  });
});
