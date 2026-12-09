# Murph Timer PWA

Simple, responsive Material Design 3 Progressive Web App (PWA) for tracking a **Murph** workout on phone, tablet, and desktop web.

## Features

- **Configurable Set Timers**: Set custom durations (in seconds) for **Pull-ups**, **Push-ups**, and **Air Squats**, plus total rounds (defaults to 20 rounds of 5/10/15). Settings persist in `localStorage`.
- **Simple Run Stopwatch**: Tap **Start Run** and **End Run** for both the opening and closing 1-mile runs.
- **Automatic Set Progression + Sound**: Each set counts down automatically, plays an offline Web Audio chime when completed, and advances to the next exercise.
- **Manual Set Reset**: Tap **Reset Set** anytime to restart the current set's allotted timer if you didn't finish within the time limit.
- **Offline PWA + Wake Lock**: Installable via `manifest.webmanifest` and `sw.js`, with Screen Wake Lock during active workouts.

## Development

```bash
npm install
npm run dev
```

## Verification

```bash
npm test
npm run lint
npm run build
```
