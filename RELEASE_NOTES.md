### Details

HabitStep is an offline Android habit tracker, workout log and step counter. All data stays on your device (local storage) — no account, no cloud, no tracking.

### New features

- **Two step counting methods** — choose in **Settings → Step Counting**:
  - **Motion Sensor** — uses the phone's hardware step counter. Very low battery use, works indoors.
  - **Location (GPS)** — tracks walking distance from GPS and converts it into steps using your stride length. Useful when the motion sensor is missing or inaccurate.
- **Location diagnostics**: live tracking status, distance today, accuracy, provider, last GPS fix, and permission state, plus Start/Stop and Reset controls.
- The day's total is now built from **incremental deltas** and kept intact when switching between methods — switching never causes a jump or double count.
- Readings are applied as soon as you return to the app, and all counting stays entirely on-device.

### Fixes

- Location mode ignores GPS jitter, poor-accuracy fixes, vehicle/cycling speeds, and single bad jumps so only real walking distance is counted.
- The native location listener is stopped automatically when you switch back to the motion sensor, saving battery.
- Old step-engine baselines are discarded on first launch after updating. A normal day total is kept, while a leftover impossible value (such as 46,000+) is cleared.
- Location permission (`ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION`) is requested at runtime, and GPS is optional in the manifest so devices without GPS can still install the app.
- Step Sensor diagnostics and calibration from v1.0.4 are retained, including reboot/glitch detection and the impossible-jump guard.

### Removals

- None.

---

Install the APK below. To update, install over the existing app; your local data is preserved.

**Note:** Location mode needs GPS/location permission and works best outdoors. It estimates steps from distance, so the count depends on your stride length (adjustable in Settings → Distance).
