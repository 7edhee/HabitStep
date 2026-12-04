import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { Habit, HabitCompletion, DailyStep, Workout, AppSettings, TargetFps, AnimationSpeed, StepCountingMethod } from '../types';
import { currentDateKey } from '../utils/dateUtils';
import StepSensor from '../plugins/stepSensor';
import LocationStep from '../plugins/locationStep';
import confetti from 'canvas-confetti';

interface HabitContextType {
  habits: Habit[];
  completions: HabitCompletion[];
  workouts: Workout[];
  stepsToday: number;
  stepGoal: number;
  setStepGoal: (goal: number) => void;
  stepSensorAvailable: boolean;
  stepDiagnostics: StepDiagnostics;
  locationDiagnostics: LocationDiagnostics;
  startLocationTracking: () => void;
  stopLocationTracking: () => void;
  resetStepTracking: () => void;
  isSimulatingSteps: boolean;
  toggleStepSimulation: () => void;
  addHabit: (name: string, goalSteps: number | null) => void;
  deleteHabit: (habitId: number) => void;
  toggleCompletion: (habitId: number, dateKey?: string) => void;
  addWorkout: (type: string, minutes: number, caloriesBurned: number | null) => void;
  deleteWorkout: (workoutId: number) => void;
  addSteps: (count: number) => void;
  setSteps: (count: number) => void;
  isHabitCompletedToday: (habit: Habit) => boolean;
  dailyStepsHistory: Record<string, number>;
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;
  isDarkMode: boolean;
  exportData: () => void;
  importData: (jsonStr: string) => boolean;
  resetToDefaultData: () => void;
  clearAllData: () => void;
}

const STORAGE_KEYS = {
  HABITS: 'habitstep_habits',
  COMPLETIONS: 'habitstep_completions',
  WORKOUTS: 'habitstep_workouts',
  DAILY_STEPS: 'habitstep_daily_steps',
  STEP_GOAL: 'habitstep_step_goal',
  STEP_TRACKER: 'habitstep_step_tracker_v3',
  SETTINGS: 'habitstep_settings_v2'
};

/** Live state of the device step sensor, surfaced in Settings for diagnostics. */
export interface StepDiagnostics {
  sensorPresent: boolean;
  permission: boolean;
  ready: boolean;
  raw: number;
  bootCount: number;
  lastUpdate: number | null;
  error: string | null;
}

/** Live state of GPS/location step tracking, surfaced in Settings. */
export interface LocationDiagnostics {
  tracking: boolean;
  permission: boolean;
  ready: boolean;
  distanceMeters: number;
  accuracy: number;
  provider: string;
  lastFix: number | null;
  lastUpdate: number | null;
  error: string | null;
}

/**
 * Incremental step tracker.
 *
 * We only ever add *deltas* from the currently selected counting method. This
 * keeps the day's total intact when switching between the hardware sensor and
 * location tracking, and means a large absolute sensor value can never be
 * mistaken for today's steps.
 */
interface StepTrackerState {
  dateKey: string;
  method: StepCountingMethod;
  sensorRaw: number | null;
  sensorBootCount: number;
  locationDistance: number | null;
  observedAt: number;
}

function readStepTrackerState(): StepTrackerState | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.STEP_TRACKER);
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    if (
      typeof parsed?.dateKey === 'string' &&
      (parsed?.method === 'sensor' || parsed?.method === 'location') &&
      typeof parsed?.observedAt === 'number'
    ) {
      return {
        dateKey: parsed.dateKey,
        method: parsed.method,
        sensorRaw: typeof parsed.sensorRaw === 'number' ? parsed.sensorRaw : null,
        sensorBootCount:
          typeof parsed.sensorBootCount === 'number' ? parsed.sensorBootCount : -1,
        locationDistance:
          typeof parsed.locationDistance === 'number' ? parsed.locationDistance : null,
        observedAt: parsed.observedAt
      };
    }
  } catch (e) {
    console.error(e);
  }
  return null;
}

function writeStepTrackerState(state: StepTrackerState) {
  try {
    localStorage.setItem(STORAGE_KEYS.STEP_TRACKER, JSON.stringify(state));
  } catch (e) {
    console.error(e);
  }
}

function clearStepTrackerState() {
  try {
    localStorage.removeItem(STORAGE_KEYS.STEP_TRACKER);
    // Clean up baselines written by older versions.
    localStorage.removeItem('habitstep_step_baseline_v2');
    localStorage.removeItem('habitstep_step_baseline');
  } catch (e) {
    console.error(e);
  }
}

const DEFAULT_STEP_GOAL = 5000;

const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'light',
  accentColor: 'vermilion',
  enableConfetti: true,
  enableVibration: true,
  strideLengthCm: 75,
  stepCalibration: 1,
  stepCountingMethod: 'sensor',
  showDistance: true,
  targetFps: 60,
  animationSpeed: 'smooth',
  reduceMotion: false
};

const DEFAULT_HABITS: Habit[] = [
  {
    id: 1,
    name: 'Walk 5,000 Steps',
    goalSteps: 5000,
    isActive: true,
    createdAt: Date.now() - 86400000 * 3
  },
  {
    id: 2,
    name: 'Drink 2.5L Water',
    goalSteps: null,
    isActive: true,
    createdAt: Date.now() - 86400000 * 5
  },
  {
    id: 3,
    name: 'Morning Stretch & Mobility',
    goalSteps: null,
    isActive: true,
    createdAt: Date.now() - 86400000 * 4
  }
];

const DEFAULT_WORKOUTS: Workout[] = [
  {
    id: 1,
    type: 'RUNNING',
    minutes: 25,
    caloriesBurned: 240,
    timestamp: Date.now() - 3600000 * 2
  }
];

function getInitialCompletions(): HabitCompletion[] {
  const today = new Date();
  const list: HabitCompletion[] = [];
  let idCounter = 1;

  for (let i = 1; i <= 3; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = currentDateKey(d);
    list.push({
      id: idCounter++,
      habitId: 2,
      dateKey: key,
      completed: true,
      timestamp: d.getTime()
    });
  }

  for (let i = 1; i <= 2; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = currentDateKey(d);
    list.push({
      id: idCounter++,
      habitId: 3,
      dateKey: key,
      completed: true,
      timestamp: d.getTime()
    });
  }

  return list;
}

const VALID_ACCENTS = new Set(['vermilion', 'indigo', 'emerald', 'rose', 'amber', 'cyan']);
const VALID_FPS = new Set<TargetFps>([30, 60, 90, 120]);
const VALID_SPEEDS = new Set<AnimationSpeed>(['instant', 'snappy', 'smooth']);

function sanitizeSettings(raw: Partial<AppSettings> | null | undefined, fallback: AppSettings): AppSettings {
  if (!raw || typeof raw !== 'object') return fallback;
  return {
    ...fallback,
    ...raw,
    accentColor: raw.accentColor && VALID_ACCENTS.has(raw.accentColor) ? raw.accentColor : fallback.accentColor,
    targetFps: raw.targetFps && VALID_FPS.has(raw.targetFps as TargetFps) ? (raw.targetFps as TargetFps) : fallback.targetFps,
    animationSpeed:
      raw.animationSpeed && VALID_SPEEDS.has(raw.animationSpeed as AnimationSpeed)
        ? (raw.animationSpeed as AnimationSpeed)
        : fallback.animationSpeed,
    reduceMotion: typeof raw.reduceMotion === 'boolean' ? raw.reduceMotion : fallback.reduceMotion,
    stepCalibration:
      typeof raw.stepCalibration === 'number' && isFinite(raw.stepCalibration)
        ? Math.min(1.5, Math.max(0.5, raw.stepCalibration))
        : fallback.stepCalibration,
    stepCountingMethod:
      raw.stepCountingMethod === 'sensor' || raw.stepCountingMethod === 'location'
        ? raw.stepCountingMethod
        : fallback.stepCountingMethod
  };
}

const HabitContext = createContext<HabitContextType | undefined>(undefined);

export const HabitProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // 1. Settings state
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (saved) {
        return sanitizeSettings(JSON.parse(saved), DEFAULT_SETTINGS);
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_SETTINGS;
  });

  // 2. Habits state
  const [habits, setHabits] = useState<Habit[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.HABITS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_HABITS;
  });

  // 3. Completions state
  const [completions, setCompletions] = useState<HabitCompletion[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.COMPLETIONS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return getInitialCompletions();
  });

  // 4. Workouts state
  const [workouts, setWorkouts] = useState<Workout[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.WORKOUTS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_WORKOUTS;
  });

  // 5. Daily Steps History
  const [dailyStepsHistory, setDailyStepsHistory] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DAILY_STEPS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    const today = currentDateKey();
    return {
      [today]: 3420
    };
  });

  // 6. Step goal
  const [stepGoal, setStepGoal] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.STEP_GOAL);
      if (saved) return Number(saved) || DEFAULT_STEP_GOAL;
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_STEP_GOAL;
  });

  const todayKey = currentDateKey();
  const stepsToday = dailyStepsHistory[todayKey] ?? 0;

  // Keep a ref so async polling callbacks always see the latest history
  const dailyStepsHistoryRef = useRef(dailyStepsHistory);
  useEffect(() => {
    dailyStepsHistoryRef.current = dailyStepsHistory;
  }, [dailyStepsHistory]);

  // Step counting state & simulation
  const [stepSensorAvailable, setStepSensorAvailable] = useState<boolean>(false);
  const [isSimulatingSteps, setIsSimulatingSteps] = useState<boolean>(false);
  const [stepDiagnostics, setStepDiagnostics] = useState<StepDiagnostics>({
    sensorPresent: false,
    permission: false,
    ready: false,
    raw: 0,
    bootCount: -1,
    lastUpdate: null,
    error: null
  });
  const [locationDiagnostics, setLocationDiagnostics] = useState<LocationDiagnostics>({
    tracking: false,
    permission: false,
    ready: false,
    distanceMeters: 0,
    accuracy: -1,
    provider: '',
    lastFix: null,
    lastUpdate: null,
    error: null
  });
  const stepMigrationDoneRef = useRef<boolean>(false);
  const locationTrackingRef = useRef<boolean>(false);

  // Dark mode resolution
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);

  const isDarkMode =
    settings.themeMode === 'dark'
      ? true
      : settings.themeMode === 'light'
      ? false
      : systemPrefersDark;

  // Sync dark mode class and reduce-motion flag to document element
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-reduce-motion', settings.reduceMotion ? 'true' : 'false');
  }, [settings.reduceMotion]);

  // Haptic vibration helper
  const triggerHaptic = useCallback(() => {
    if (
      settings.enableVibration &&
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      try {
        navigator.vibrate(35);
      } catch (_) {}
    }
  }, [settings.enableVibration]);

  // Sync settings to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.error(e);
    }
  }, [settings]);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  // Sync state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HABITS, JSON.stringify(habits));
    } catch (e) {
      console.error(e);
    }
  }, [habits]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.COMPLETIONS, JSON.stringify(completions));
    } catch (e) {
      console.error(e);
    }
  }, [completions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.WORKOUTS, JSON.stringify(workouts));
    } catch (e) {
      console.error(e);
    }
  }, [workouts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DAILY_STEPS, JSON.stringify(dailyStepsHistory));
    } catch (e) {
      console.error(e);
    }
  }, [dailyStepsHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.STEP_GOAL, stepGoal.toString());
    } catch (e) {
      console.error(e);
    }
  }, [stepGoal]);

  // Auto-complete step-based habits whenever steps change
  const syncStepHabits = useCallback(
    (currentSteps: number, key: string) => {
      setCompletions((prev) => {
        let updated = [...prev];
        let changed = false;

        const activeStepHabits = habits.filter(
          (h) => h.isActive && h.goalSteps !== null && h.goalSteps > 0
        );

        for (const habit of activeStepHabits) {
          const goal = habit.goalSteps!;
          const achieved = currentSteps >= goal;
          const existingIdx = updated.findIndex(
            (c) => c.habitId === habit.id && c.dateKey === key
          );

          if (existingIdx >= 0) {
            if (updated[existingIdx].completed !== achieved) {
              updated[existingIdx] = {
                ...updated[existingIdx],
                completed: achieved,
                timestamp: Date.now()
              };
              changed = true;
            }
          } else if (achieved) {
            updated.push({
              id: Date.now() + Math.floor(Math.random() * 1000),
              habitId: habit.id,
              dateKey: key,
              completed: true,
              timestamp: Date.now()
            });
            changed = true;

            if (settings.enableConfetti) {
              try {
                confetti({
                  particleCount: 50,
                  spread: 60,
                  origin: { y: 0.7 }
                });
              } catch (_) {}
            }
            triggerHaptic();
          }
        }

        return changed ? updated : prev;
      });
    },
    [habits, settings.enableConfetti, triggerHaptic]
  );

  // Add a positive step delta to today's total (incremental tracking).
  const applyStepDelta = useCallback(
    (delta: number, key: string) => {
      if (!delta) return;
      const current = dailyStepsHistoryRef.current[key] ?? 0;
      const next = Math.max(0, current + delta);
      dailyStepsHistoryRef.current = { ...dailyStepsHistoryRef.current, [key]: next };
      setDailyStepsHistory((prev) =>
        prev[key] === next ? prev : { ...prev, [key]: next }
      );
      syncStepHabits(next, key);
    },
    [syncStepHabits]
  );

  // Add / set steps
  const setSteps = useCallback(
    (count: number) => {
      const key = currentDateKey();
      const clamped = Math.max(0, count);
      dailyStepsHistoryRef.current = { ...dailyStepsHistoryRef.current, [key]: clamped };
      setDailyStepsHistory((prev) => ({
        ...prev,
        [key]: clamped
      }));
      syncStepHabits(clamped, key);
      triggerHaptic();
    },
    [syncStepHabits, triggerHaptic]
  );

  const resetStepTracking = useCallback(() => {
    clearStepTrackerState();
    const key = currentDateKey();
    dailyStepsHistoryRef.current = { ...dailyStepsHistoryRef.current, [key]: 0 };
    setDailyStepsHistory((prev) => (prev[key] === 0 ? prev : { ...prev, [key]: 0 }));
    setStepDiagnostics((prev) => ({ ...prev, lastUpdate: null }));
    setLocationDiagnostics((prev) => ({
      ...prev,
      distanceMeters: 0,
      ready: false,
      lastFix: null
    }));
    try {
      LocationStep.reset().catch(() => {});
    } catch {
      // Plugin unavailable (web/desktop)
    }
    triggerHaptic();
  }, [triggerHaptic]);

  const startLocationTracking = useCallback(async () => {
    try {
      const status = await LocationStep.start();
      const distance = Math.max(0, Number(status.distanceMeters) || 0);
      locationTrackingRef.current = !!status.tracking;
      setLocationDiagnostics({
        tracking: !!status.tracking,
        permission: !!status.permission,
        ready: !!status.ready,
        distanceMeters: distance,
        accuracy: Number(status.accuracy) || -1,
        provider: status.provider || '',
        lastFix: status.lastFix ? Number(status.lastFix) : null,
        lastUpdate: Date.now(),
        error: null
      });
      // Anchor the incremental tracker at the current distance so switching
      // to location mode never causes a jump in today's step count.
      writeStepTrackerState({
        dateKey: currentDateKey(),
        method: 'location',
        sensorRaw: null,
        sensorBootCount: -1,
        locationDistance: distance,
        observedAt: Date.now()
      });
      triggerHaptic();
    } catch (e) {
      setLocationDiagnostics((prev) => ({
        ...prev,
        tracking: false,
        error: String((e as Error)?.message ?? e)
      }));
    }
  }, [triggerHaptic]);

  const stopLocationTracking = useCallback(async () => {
    try {
      const status = await LocationStep.stop();
      locationTrackingRef.current = false;
      setLocationDiagnostics((prev) => ({
        ...prev,
        tracking: false,
        permission: !!status.permission,
        ready: !!status.ready,
        distanceMeters: Math.max(0, Number(status.distanceMeters) || 0),
        accuracy: Number(status.accuracy) || -1,
        provider: status.provider || '',
        lastFix: status.lastFix ? Number(status.lastFix) : null,
        lastUpdate: Date.now(),
        error: null
      }));
      triggerHaptic();
    } catch (e) {
      setLocationDiagnostics((prev) => ({
        ...prev,
        tracking: false,
        error: String((e as Error)?.message ?? e)
      }));
    }
  }, [triggerHaptic]);

  const addSteps = useCallback(
    (count: number) => {
      const key = currentDateKey();
      const current = dailyStepsHistoryRef.current[key] ?? 0;
      const nextSteps = Math.max(0, current + count);
      dailyStepsHistoryRef.current = { ...dailyStepsHistoryRef.current, [key]: nextSteps };
      setDailyStepsHistory((prev) => ({
        ...prev,
        [key]: nextSteps
      }));
      syncStepHabits(nextSteps, key);
      triggerHaptic();
    },
    [syncStepHabits, triggerHaptic]
  );

  // Step simulation loop
  useEffect(() => {
    if (!isSimulatingSteps) return;
    const interval = setInterval(() => {
      addSteps(Math.floor(Math.random() * 4) + 1);
    }, 1200);
    return () => clearInterval(interval);
  }, [isSimulatingSteps, addSteps]);

  const toggleStepSimulation = useCallback(() => {
    setIsSimulatingSteps((prev) => !prev);
    triggerHaptic();
  }, [triggerHaptic]);

  // Hardware step sensor (motion) — incremental, delta-based counting.
  useEffect(() => {
    if (settings.stepCountingMethod !== 'sensor') return;
    let cancelled = false;
    let sensorErrorLogged = false;

    const loadDeviceSteps = async () => {
      // Don't let live sensor readings overwrite the step simulator.
      if (isSimulatingSteps) return;
      try {
        const res = await StepSensor.getStepCount();
        if (cancelled) return;

        const now = Date.now();
        const raw = Math.max(0, Math.floor(res?.steps ?? 0));
        const bootCount = typeof res?.bootCount === 'number' ? res.bootCount : -1;

        setStepDiagnostics({
          sensorPresent: !!res?.sensorPresent,
          permission: !!res?.permission,
          ready: !!res?.ready,
          raw,
          bootCount,
          lastUpdate: now,
          error: null
        });

        // Ignore the plugin's default 0 until the sensor has produced a real
        // reading. We only ever add deltas, so the absolute lifetime counter
        // can never appear as today's steps.
        if (!res?.ready) return;

        const key = currentDateKey();
        const previous = readStepTrackerState();

        if (
          !previous ||
          previous.dateKey !== key ||
          previous.method !== 'sensor' ||
          previous.sensorRaw === null
        ) {
          // First reading of the day, or the user just switched methods:
          // anchor here without adding the absolute counter.
          writeStepTrackerState({
            dateKey: key,
            method: 'sensor',
            sensorRaw: raw,
            sensorBootCount: bootCount,
            locationDistance: previous?.locationDistance ?? null,
            observedAt: now
          });
          setStepSensorAvailable(true);
          return;
        }

        const prevRaw = previous.sensorRaw;
        const rebooted =
          previous.sensorBootCount !== -1 &&
          bootCount !== -1 &&
          previous.sensorBootCount !== bootCount;
        const elapsedSec = Math.max(0, (now - previous.observedAt) / 1000);
        let deltaRaw = raw - prevRaw;

        // Ignore reboots, counter resets and impossible jumps; move the
        // reference forward so the next delta is measured from the new value.
        if (rebooted || deltaRaw < 0 || deltaRaw > elapsedSec * 6 + 200) {
          deltaRaw = 0;
        }

        writeStepTrackerState({
          dateKey: key,
          method: 'sensor',
          sensorRaw: raw,
          sensorBootCount: bootCount,
          locationDistance: previous.locationDistance,
          observedAt: now
        });

        if (deltaRaw > 0) {
          applyStepDelta(Math.round(deltaRaw * settings.stepCalibration), key);
        }
        setStepSensorAvailable(true);
      } catch (e) {
        // Native step sensor plugin unavailable (web/desktop), permission
        // denied, or a permission request is already in progress.
        setStepDiagnostics((prev) => ({
          ...prev,
          ready: false,
          error: String((e as Error)?.message ?? e)
        }));
        if (!sensorErrorLogged) {
          console.warn('Step sensor unavailable:', e);
          sensorErrorLogged = true;
        }
      }
    };

    loadDeviceSteps();
    const intervalId = setInterval(loadDeviceSteps, 2000);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [
    applyStepDelta,
    isSimulatingSteps,
    settings.stepCalibration,
    settings.stepCountingMethod
  ]);

  // Location (GPS) step counting — converts distance deltas into steps.
  useEffect(() => {
    if (settings.stepCountingMethod !== 'location') return;
    let cancelled = false;
    let locationErrorLogged = false;
    let startAttempted = false;

    const applyStatus = (status: Awaited<ReturnType<typeof LocationStep.getStatus>>) => {
      const now = Date.now();
      const distance = Math.max(0, Number(status.distanceMeters) || 0);
      locationTrackingRef.current = !!status.tracking;

      setLocationDiagnostics({
        tracking: !!status.tracking,
        permission: !!status.permission,
        ready: !!status.ready,
        distanceMeters: distance,
        accuracy: Number(status.accuracy) || -1,
        provider: status.provider || '',
        lastFix: status.lastFix ? Number(status.lastFix) : null,
        lastUpdate: now,
        error: null
      });

      const key = currentDateKey();
      const previous = readStepTrackerState();

      if (
        !previous ||
        previous.dateKey !== key ||
        previous.method !== 'location' ||
        previous.locationDistance === null
      ) {
        writeStepTrackerState({
          dateKey: key,
          method: 'location',
          sensorRaw: previous?.sensorRaw ?? null,
          sensorBootCount: previous?.sensorBootCount ?? -1,
          locationDistance: distance,
          observedAt: now
        });
        return;
      }

      const prevDistance = previous.locationDistance;
      let deltaMeters = distance - prevDistance;
      // Plugin reset or an unrealistic jump: move the reference forward.
      // Allow for legitimate distance accumulated while the app was in the
      // background (the native listener keeps recording).
      const elapsedSec = Math.max(0, (now - previous.observedAt) / 1000);
      const maxPlausibleMeters = elapsedSec * 3 + 100;
      if (deltaMeters < 0 || deltaMeters > maxPlausibleMeters) {
        deltaMeters = 0;
      }

      writeStepTrackerState({
        dateKey: key,
        method: 'location',
        sensorRaw: previous.sensorRaw,
        sensorBootCount: previous.sensorBootCount,
        locationDistance: distance,
        observedAt: now
      });

      const strideMeters = settings.strideLengthCm / 100;
      if (deltaMeters > 0 && strideMeters > 0) {
        applyStepDelta(Math.round(deltaMeters / strideMeters), key);
      }
      setStepSensorAvailable(true);
    };

    const reportError = (e: unknown) => {
      if (!locationErrorLogged) {
        console.warn('Location step tracking unavailable:', e);
        locationErrorLogged = true;
      }
      setLocationDiagnostics((prev) => ({
        ...prev,
        tracking: false,
        error: String((e as Error)?.message ?? e)
      }));
    };

    // Re-arm the native location listener after a cold start. Permission is
    // requested here on first use; a denial is surfaced in diagnostics and the
    // user can retry from Settings.
    const ensureStarted = async () => {
      if (startAttempted) return;
      startAttempted = true;
      try {
        const status = await LocationStep.start();
        if (!cancelled) applyStatus(status);
      } catch (e) {
        if (!cancelled) reportError(e);
      }
    };

    const pollLocation = async () => {
      // Don't let live location readings overwrite the step simulator.
      if (isSimulatingSteps) return;
      try {
        const status = await LocationStep.getStatus();
        if (cancelled) return;
        applyStatus(status);
      } catch (e) {
        if (!cancelled) reportError(e);
      }
    };

    ensureStarted();
    pollLocation();
    const intervalId = setInterval(pollLocation, 2000);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [applyStepDelta, isSimulatingSteps, settings.stepCountingMethod, settings.strideLengthCm]);

  // Stop the native location listener when the user switches back to the
  // hardware sensor (or location tracking is otherwise not the active method).
  useEffect(() => {
    if (settings.stepCountingMethod === 'location') return;
    try {
      LocationStep.stop().catch(() => {});
    } catch {
      // Plugin unavailable (web/desktop)
    }
  }, [settings.stepCountingMethod]);

  // One-time migration to the incremental step engine. Old baselines are
  // discarded; a normal day total is preserved, while a leftover impossible
  // value from older versions (e.g. the 46,000+ jump) is cleared.
  useEffect(() => {
    if (stepMigrationDoneRef.current) return;
    stepMigrationDoneRef.current = true;
    try {
      if (localStorage.getItem('habitstep_step_engine_v3_migrated')) return;
      localStorage.setItem('habitstep_step_engine_v3_migrated', '1');
    } catch {
      return;
    }
    clearStepTrackerState();
    const key = currentDateKey();
    const current = dailyStepsHistoryRef.current[key] ?? 0;
    if (current > 40000) {
      dailyStepsHistoryRef.current = { ...dailyStepsHistoryRef.current, [key]: 0 };
      setDailyStepsHistory((prev) => (prev[key] === 0 ? prev : { ...prev, [key]: 0 }));
    }
  }, []);

  // Add habit
  const addHabit = useCallback(
    (name: string, goalSteps: number | null) => {
      const newHabit: Habit = {
        id: Date.now(),
        name: name.trim(),
        goalSteps: goalSteps && goalSteps > 0 ? goalSteps : null,
        isActive: true,
        createdAt: Date.now()
      };
      setHabits((prev) => [...prev, newHabit]);

      if (newHabit.goalSteps && stepsToday >= newHabit.goalSteps) {
        setCompletions((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            habitId: newHabit.id,
            dateKey: currentDateKey(),
            completed: true,
            timestamp: Date.now()
          }
        ]);
      }
      triggerHaptic();
    },
    [stepsToday, triggerHaptic]
  );

  // Delete habit
  const deleteHabit = useCallback(
    (habitId: number) => {
      setHabits((prev) => prev.filter((h) => h.id !== habitId));
      setCompletions((prev) => prev.filter((c) => c.habitId !== habitId));
      triggerHaptic();
    },
    [triggerHaptic]
  );

  // Toggle completion
  const toggleCompletion = useCallback(
    (habitId: number, targetDateKey?: string) => {
      const dateKey = targetDateKey || currentDateKey();
      setCompletions((prev) => {
        const existsIndex = prev.findIndex(
          (c) => c.habitId === habitId && c.dateKey === dateKey && c.completed
        );

        if (existsIndex >= 0) {
          triggerHaptic();
          return prev.filter((_, idx) => idx !== existsIndex);
        } else {
          if (settings.enableConfetti) {
            try {
              confetti({
                particleCount: 40,
                spread: 50,
                origin: { y: 0.8 }
              });
            } catch (_) {}
          }
          triggerHaptic();

          return [
            ...prev,
            {
              id: Date.now(),
              habitId,
              dateKey,
              completed: true,
              timestamp: Date.now()
            }
          ];
        }
      });
    },
    [settings.enableConfetti, triggerHaptic]
  );

  // Add workout
  const addWorkout = useCallback(
    (type: string, minutes: number, caloriesBurned: number | null) => {
      const newWorkout: Workout = {
        id: Date.now(),
        type: type.trim().toUpperCase(),
        minutes: Math.max(1, minutes),
        caloriesBurned: caloriesBurned && caloriesBurned > 0 ? caloriesBurned : null,
        timestamp: Date.now()
      };
      setWorkouts((prev) => [newWorkout, ...prev]);
      triggerHaptic();
    },
    [triggerHaptic]
  );

  // Delete workout
  const deleteWorkout = useCallback(
    (workoutId: number) => {
      setWorkouts((prev) => prev.filter((w) => w.id !== workoutId));
      triggerHaptic();
    },
    [triggerHaptic]
  );

  // Check if habit is completed today
  const isHabitCompletedToday = useCallback(
    (habit: Habit): boolean => {
      const key = currentDateKey();
      if (habit.goalSteps !== null && habit.goalSteps > 0) {
        return stepsToday >= habit.goalSteps;
      }
      return completions.some((c) => c.habitId === habit.id && c.dateKey === key && c.completed);
    },
    [stepsToday, completions]
  );

  // Reset to default
  const resetToDefaultData = useCallback(() => {
    setHabits(DEFAULT_HABITS);
    setCompletions(getInitialCompletions());
    setWorkouts(DEFAULT_WORKOUTS);
    const key = currentDateKey();
    setDailyStepsHistory({ [key]: 3420 });
    setStepGoal(DEFAULT_STEP_GOAL);
    setSettings(DEFAULT_SETTINGS);
    clearStepTrackerState();
    triggerHaptic();
  }, [triggerHaptic]);

  // Clear all data
  const clearAllData = useCallback(() => {
    setHabits([]);
    setCompletions([]);
    setWorkouts([]);
    const key = currentDateKey();
    setDailyStepsHistory({ [key]: 0 });
    clearStepTrackerState();
    triggerHaptic();
  }, [triggerHaptic]);

  // Export data as JSON
  const exportData = useCallback(() => {
    const data = {
      version: '1.1.0',
      exportedAt: new Date().toISOString(),
      habits,
      completions,
      workouts,
      dailyStepsHistory,
      stepGoal,
      settings
    };
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `habitstep-backup-${currentDateKey()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    triggerHaptic();
  }, [habits, completions, workouts, dailyStepsHistory, stepGoal, settings, triggerHaptic]);

  // Import data from JSON
  const importData = useCallback(
    (jsonStr: string): boolean => {
      try {
        const parsed = JSON.parse(jsonStr);
        if (Array.isArray(parsed.habits)) setHabits(parsed.habits);
        if (Array.isArray(parsed.completions)) setCompletions(parsed.completions);
        if (Array.isArray(parsed.workouts)) setWorkouts(parsed.workouts);
        if (parsed.dailyStepsHistory && typeof parsed.dailyStepsHistory === 'object') {
          setDailyStepsHistory(parsed.dailyStepsHistory);
        }
        if (typeof parsed.stepGoal === 'number' && parsed.stepGoal > 0) {
          setStepGoal(parsed.stepGoal);
        }
        if (parsed.settings && typeof parsed.settings === 'object') {
          setSettings((prev) => sanitizeSettings(parsed.settings, prev));
        }
        triggerHaptic();
        return true;
      } catch (err) {
        console.error('Import error:', err);
        return false;
      }
    },
    [triggerHaptic]
  );

  return (
    <HabitContext.Provider
      value={{
        habits,
        completions,
        workouts,
        stepsToday,
        stepGoal,
        setStepGoal,
        stepSensorAvailable,
        stepDiagnostics,
        locationDiagnostics,
        startLocationTracking,
        stopLocationTracking,
        resetStepTracking,
        isSimulatingSteps,
        toggleStepSimulation,
        addHabit,
        deleteHabit,
        toggleCompletion,
        addWorkout,
        deleteWorkout,
        addSteps,
        setSteps,
        isHabitCompletedToday,
        dailyStepsHistory,
        settings,
        updateSettings,
        isDarkMode,
        exportData,
        importData,
        resetToDefaultData,
        clearAllData
      }}
    >
      {children}
    </HabitContext.Provider>
  );
};

export const useHabit = (): HabitContextType => {
  const context = useContext(HabitContext);
  if (!context) {
    throw new Error('useHabit must be used within a HabitProvider');
  }
  return context;
};
