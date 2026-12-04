### Details

HabitStep is an offline Android habit tracker, workout log and step counter. All data stays on your device (local storage) — no account, no cloud, no tracking.

### New features

- **Step Sensor diagnostics** in Settings: live status, raw hardware counter, boot count, permission state, last reading time and any sensor error.
- **Step calibration** slider (×0.50–×1.50): align the app's step count with your phone's built-in health tracker. Adjusts only new steps; 1.00 means no change.
- **Reset step tracking** button: clears today's baseline and re-syncs from the current sensor reading.
- Step readings now update every **2 seconds** (previously 5) for a more responsive count.

### Fixes

- Detects **device reboots** using Android's boot count. The counter reset is handled without losing today's progress, and a temporary counter drop is no longer mistaken for a reboot.
- Rejects **physically impossible jumps** (such as the full lifetime counter suddenly appearing as today's steps) and self-heals if an anomaly persists.
- Old/invalid baselines from previous versions are discarded automatically, so any leftover 46,000+ value is cleared on first launch after updating.
- Step sensor permission (`ACTIVITY_RECOGNITION`) is still requested on Android 10+ / Android 16, and the listener re-registers when returning to the app.
- Manual step corrections (step editor) now re-anchor the sensor baseline, so they are no longer overwritten by the next sensor poll.
- App shell uses a fixed height (`h-screen` + `overflow-hidden`) so the main content area scrolls correctly.

### Removals

- None.

---

Install the APK below. To update, install over the existing app; your local data is preserved.
