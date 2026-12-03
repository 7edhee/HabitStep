### Details

HabitStep is an offline Android habit tracker, workout log and step counter. All data stays on your device (local storage) — no account, no cloud, no tracking.

### New features

- **Real device step counting** via the native Android step sensor (`Sensor.TYPE_STEP_COUNTER`) through a custom Capacitor `StepSensor` plugin.
- **Daily step baselines**: the sensor's lifetime counter is converted into "steps today" and stays correct across midnight and device reboots.
- Step-based habits now auto-complete as the sensor count reaches their goal.

### Fixes

- Fixed the **46,000+ step jump** on first use. The plugin used to return a default `0` before the sensor had produced its first reading, which was then saved as the baseline; the next reading made the whole lifetime counter appear as "steps today". The plugin now reports whether a real reading exists, and the app ignores readings until it does.
- Invalid baselines created by the previous version are discarded automatically (new baseline storage), so the count self-heals after updating.
- Step counter requests the required **`ACTIVITY_RECOGNITION`** runtime permission (mandatory for step sensors on Android 10+ / Android 16) and only registers the sensor once it is granted.
- Sensor readings no longer jump or reset to zero during normal use.
- The step simulator in the step editor is now labelled as a simulator instead of claiming to be the live sensor.
- App shell uses a fixed height (`h-screen` + `overflow-hidden`) so the main content area scrolls correctly.

### Removals

- None.

---

Install the APK below. To update, install over the existing app; your local data is preserved.
