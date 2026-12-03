# HabitStep (React Web Edition)

HabitStep is a responsive daily habit tracker, step counter, and workout logger rewritten from the original Android application as a modern React SPA.

## Features

- **Step Counter & Tracking**:
  - Live step counter with daily step goal progress bar (default 5,000 steps).
  - Quick step adjustments (+500, +1,000) and step goal customization.
  - Step simulation mode for testing or mobile device motion detection.
  - Step-based habits automatically mark as completed once today's steps meet the goal.
- **Workout Logging**:
  - Log workouts with activity type, duration in minutes, and estimated calories burned.
  - Quick activity presets (Running, Walking, Cycling, Swimming, HIIT, Yoga, Weight Training).
  - Delete logged workouts.
- **Habits & Streaks**:
  - Add custom daily habits with optional step goals.
  - One-tap check-in for manual habits.
  - Current streak and all-time best streak calculations preserving the original business logic.
  - Delete and manage habits.
- **Stats & History**:
  - 7-day visual step activity bar chart.
  - Total workouts logged, active time, and total calories burned.
  - All-time best streak and total check-ins completed.
- **100% Offline & Private**:
  - Persists all habits, completions, daily steps, and workouts locally in browser storage.
  - No external account or network required.

## Tech Stack

- **Framework**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Animations**: Canvas Confetti for milestone completions

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Production build
npm run build
```
