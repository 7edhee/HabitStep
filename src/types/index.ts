export interface Habit {
  id: number;
  name: string;
  goalSteps: number | null;
  isActive: boolean;
  createdAt: number;
}

export interface HabitCompletion {
  id: number;
  habitId: number;
  dateKey: string; // YYYY-MM-DD
  completed: boolean;
  timestamp: number;
}

export interface DailyStep {
  id?: number;
  dateKey: string; // YYYY-MM-DD
  steps: number;
}

export interface Workout {
  id: number;
  type: string;
  minutes: number;
  caloriesBurned: number | null;
  timestamp: number;
}

export type TabType = 'today' | 'habits' | 'stats' | 'analytics' | 'settings';

export type ThemeMode = 'light' | 'dark' | 'system';

export type AccentColor = 'vermilion' | 'indigo' | 'emerald' | 'rose' | 'amber' | 'cyan';

export type TargetFps = 30 | 60 | 90 | 120;

export type AnimationSpeed = 'instant' | 'snappy' | 'smooth';

/** How steps are counted: hardware motion sensor or GPS/location distance. */
export type StepCountingMethod = 'sensor' | 'location';

export interface AppSettings {
  themeMode: ThemeMode;
  accentColor: AccentColor;
  enableConfetti: boolean;
  enableVibration: boolean;
  strideLengthCm: number;
  /** Multiplier applied to new sensor steps to calibrate against another tracker. */
  stepCalibration: number;
  stepCountingMethod: StepCountingMethod;
  showDistance: boolean;
  targetFps: TargetFps;
  animationSpeed: AnimationSpeed;
  reduceMotion: boolean;
}
