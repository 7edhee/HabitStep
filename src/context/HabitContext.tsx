import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { Habit, HabitCompletion, DailyStep, Workout, AppSettings, TargetFps, AnimationSpeed } from '../types';
import { currentDateKey } from '../utils/dateUtils';
import StepSensor from '../plugins/stepSensor';
import confetti from 'canvas-confetti';

interface HabitContextType {
  habits: Habit[];
  completions: HabitCompletion[];
  workouts: Workout[];
  stepsToday: number;
  stepGoal: number;
  setStepGoal: (goal: number) => void;
  stepSensorAvailable: boolean;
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
  STEP_BASELINE: 'habitstep_step_baseline_v2',
  SETTINGS: 'habitstep_settings_v2'
};

/**
 * The Android step counter sensor reports a cumulative value since the device
 * booted (and resets to 0 on reboot). We keep a baseline so we can show the
 * number of steps taken *today* instead of the lifetime counter.
 */
interface StepBaseline {
  dateKey: string;
  /** Raw sensor value when the baseline was taken. */
  raw: number;
  /** Steps already accumulated today before `raw` was captured. */
  base: number;
}

function readStepBaseline(): StepBaseline | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.STEP_BASELINE);
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    if (
      typeof parsed?.dateKey === 'string' &&
      typeof parsed?.raw === 'number' &&
      typeof parsed?.base === 'number'
    ) {
      return parsed as StepBaseline;
    }
  } catch (e) {
    console.error(e);
  }
  return null;
}

function writeStepBaseline(baseline: StepBaseline) {
  try {
    localStorage.setItem(STORAGE_KEYS.STEP_BASELINE, JSON.stringify(baseline));
  } catch (e) {
    console.error(e);
  }
}

function clearStepBaseline() {
  try {
    localStorage.removeItem(STORAGE_KEYS.STEP_BASELINE);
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
    reduceMotion: typeof raw.reduceMotion === 'boolean' ? raw.reduceMotion : fallback.reduceMotion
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

  // Step sensor availability & simulation
  const [stepSensorAvailable, setStepSensorAvailable] = useState<boolean>(false);
  const [isSimulatingSteps, setIsSimulatingSteps] = useState<boolean>(false);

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

  // Check device motion / sensor availability
  useEffect(() => {
    if (typeof window !== 'undefined' && 'DeviceMotionEvent' in window) {
      setStepSensorAvailable(true);
    }
  }, []);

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

  // Add / set steps
  const setSteps = useCallback(
    (count: number) => {
      const key = currentDateKey();
      const clamped = Math.max(0, count);
      setDailyStepsHistory((prev) => ({
        ...prev,
        [key]: clamped
      }));
      syncStepHabits(clamped, key);
      triggerHaptic();
    },
    [syncStepHabits, triggerHaptic]
  );

  const addSteps = useCallback(
    (count: number) => {
      const key = currentDateKey();
      setDailyStepsHistory((prev) => {
        const current = prev[key] ?? 0;
        const nextSteps = Math.max(0, current + count);
        syncStepHabits(nextSteps, key);
        return {
          ...prev,
          [key]: nextSteps
        };
      });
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

  // Real device step sensor via Capacitor native plugin — poll & sync steps into state
  useEffect(() => {
    let cancelled = false;
    let sensorErrorLogged = false;

    const loadDeviceSteps = async () => {
      // Don't let live sensor readings overwrite the step simulator.
      if (isSimulatingSteps) return;
      try {
        const res = await StepSensor.getStepCount();
        if (cancelled) return;

        // Ignore the plugin's default 0 until the sensor has produced a real
        // reading; otherwise 0 would be saved as the baseline and the full
        // lifetime counter would show up as "steps today".
        if (!res?.ready) return;

        // Raw value is cumulative since boot, so derive today's steps from a baseline
        const raw = Math.max(0, Math.floor(res.steps ?? 0));
        const key = currentDateKey();
        let baseline = readStepBaseline();

        if (!baseline || baseline.dateKey !== key || raw < baseline.raw) {
          // First reading, a new day, or the device rebooted (counter reset).
          // On reboot, carry over the steps already recorded today.
          const carriedOver =
            baseline && baseline.dateKey === key
              ? dailyStepsHistoryRef.current[key] ?? 0
              : 0;
          baseline = { dateKey: key, raw, base: carriedOver };
          writeStepBaseline(baseline);
        }

        const steps = Math.max(0, baseline.base + Math.max(0, raw - baseline.raw));
        setDailyStepsHistory((prev) =>
          prev[key] === steps ? prev : { ...prev, [key]: steps }
        );
        syncStepHabits(steps, key);
        setStepSensorAvailable(true);
      } catch (e) {
        // Native step sensor plugin unavailable (web/desktop), permission
        // denied, or a permission request is already in progress.
        if (!sensorErrorLogged) {
          console.warn('Step sensor unavailable:', e);
          sensorErrorLogged = true;
        }
      }
    };

    // Discard any stale "today" value from older versions that lacked a
    // valid sensor baseline (e.g. the 46,000+ jump).
    const key = currentDateKey();
    if (!readStepBaseline()) {
      setDailyStepsHistory((prev) => (prev[key] === 0 ? prev : { ...prev, [key]: 0 }));
    }

    loadDeviceSteps();
    const intervalId = setInterval(loadDeviceSteps, 5000);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [syncStepHabits, isSimulatingSteps]);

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
    clearStepBaseline();
    triggerHaptic();
  }, [triggerHaptic]);

  // Clear all data
  const clearAllData = useCallback(() => {
    setHabits([]);
    setCompletions([]);
    setWorkouts([]);
    const key = currentDateKey();
    setDailyStepsHistory({ [key]: 0 });
    clearStepBaseline();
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
