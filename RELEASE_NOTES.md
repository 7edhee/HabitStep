### Details

HabitStep is an offline Android habit tracker, workout log and step counter. All data stays on your device (local storage) — no account, no cloud, no tracking.

### New features

- **Real device step counting** via the native Android step sensor (`Sensor.TYPE_STEP_COUNTER`) through a custom Capacitor `StepSensor` plugin.
- **Daily step baselines**: the sensor's lifetime counter is converted into "steps today" and stays correct across midnight and device reboots.
- Step-based habits now auto-complete as the sensor count reaches their goal.

### Fixes

- Step counter now requests the required **`ACTIVITY_RECOGNITION`** runtime permission (mandatory for step sensors on Android 10+ / Android 16). The sensor is only registered after the permission is granted, so readings no longer stay at 0.
- Removed the erratic jumping/returning-to-zero behaviour caused by treating the sensor's lifetime value as today's steps.
- Sensor listener is registered during plugin `load()` once permission is available, so counts start reliably at launch.
- App shell uses a fixed height (`h-screen` + `overflow-hidden`) so the main content area scrolls correctly.

### Removals

- None.

---

Install the APK below. To update, install over the existing app; your local data is preserved.
