# HabitStep

Offline habit tracker and step counter for Android (Android 10 / API 26+ minimum, targets Android 10 / API 29).

## App idea

- **Step Counter**: Uses the device's step sensor (`SensorManager` / `TYPE_STEP_COUNTER`) to count daily steps while the app is running, and persists the daily step total in a local Room database.
- **Workout Log**: Add manual workout logs (type, duration, calories) or rely on step-based habits.
- **Habits & Streaks**: Add daily habits (optionally with a step goal). Mark them done manually or let step goals auto-complete. Streak and best-streak counters are calculated locally.

Everything runs **100% offline** — all data is stored in a local Room database (`habitstep.db`) and no network calls are made.

## Tech stack

- Kotlin
- Jetpack Compose (Material 3)
- Room + Flow (local persistence)
- Android ViewModel + Sensors
- minSdk 29, targetSdk 34, compileSdk 34

## Build

1. Open the `HabitStep` folder in **Android Studio**.
2. Let Gradle sync (downloads required dependencies).
3. Run on an emulator or a physical device.

Note: Physical devices without a real step counter sensor can still use manual workout logs and manual habits; the app detects sensor availability.
