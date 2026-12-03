import { Habit, HabitCompletion, Workout } from '../types';
import { addDays, currentDateKey } from './dateUtils';
import { StreakUtils } from './streakUtils';

export interface DailyInsightPoint {
  key: string;
  shortLabel: string;
  fullLabel: string;
  steps: number;
  goalMet: boolean;
  checkIns: number;
  workoutMins: number;
}

export interface MonthlyWeekBucket {
  label: string;
  steps: number;
  goalDays: number;
}

export interface YearlyMonthPoint {
  monthIndex: number;
  monthLabel: string;
  steps: number;
  activeDays: number;
  goalDays: number;
  checkIns: number;
  workoutMins: number;
  isCurrentMonth: boolean;
}

export interface HabitConsistencyRow {
  id: number;
  name: string;
  completedDays30: number;
  rate30: number;
  currentStreak: number;
  bestStreak: number;
}

export interface WorkoutTypeRow {
  type: string;
  count: number;
  totalMinutes: number;
  totalCalories: number;
}

export interface AnalyticsSnapshot {
  weekly: {
    days: DailyInsightPoint[];
    totalSteps: number;
    avgSteps: number;
    activeDays: number;
    goalDays: number;
    distanceKm: string;
    calories: number;
    totalCheckIns: number;
    totalWorkoutMins: number;
    deltaPercent: number | null;
    bestDay: { label: string; steps: number };
  };
  monthly: {
    days: DailyInsightPoint[];
    weekBuckets: MonthlyWeekBucket[];
    totalSteps: number;
    avgSteps: number;
    activeDays: number;
    goalDays: number;
    distanceKm: string;
    calories: number;
    totalCheckIns: number;
    totalWorkoutMins: number;
    deltaPercent: number | null;
    bestDay: { label: string; steps: number };
  };
  yearly: {
    year: number;
    months: YearlyMonthPoint[];
    totalSteps: number;
    avgMonthlySteps: number;
    activeDays: number;
    goalDays: number;
    distanceKm: string;
    calories: number;
    totalCheckIns: number;
    totalWorkoutMins: number;
    peakMonth: { label: string; steps: number };
  };
  habitStats: {
    rows: HabitConsistencyRow[];
    bestStreak: number;
    overallRate30: number;
    totalCheckIns: number;
  };
  workoutStats: {
    byType: WorkoutTypeRow[];
    totalSessions: number;
    totalMinutes: number;
    totalCalories: number;
    avgMinutes: number;
  };
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function computeAnalyticsSnapshot(params: {
  dailyStepsHistory: Record<string, number>;
  habits: Habit[];
  completions: HabitCompletion[];
  workouts: Workout[];
  stepGoal: number;
  strideLengthCm: number;
}): AnalyticsSnapshot {
  const { dailyStepsHistory, habits, completions, workouts, stepGoal, strideLengthCm } = params;
  const targetGoal = Math.max(1, stepGoal);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  // Index completions by dateKey
  const checkInsByDate = new Map<string, number>();
  const completedSet = new Set<string>();
  for (const c of completions) {
    if (!c.completed) continue;
    checkInsByDate.set(c.dateKey, (checkInsByDate.get(c.dateKey) ?? 0) + 1);
    completedSet.add(`${c.habitId}:${c.dateKey}`);
  }

  // Index workouts by dateKey
  const workoutMinsByDate = new Map<string, number>();
  for (const w of workouts) {
    const key = currentDateKey(new Date(w.timestamp));
    workoutMinsByDate.set(key, (workoutMinsByDate.get(key) ?? 0) + w.minutes);
  }

  // Also include step-based habits achieved on a given dateKey
  const stepHabits = habits.filter((h) => h.isActive && h.goalSteps !== null && h.goalSteps > 0);

  const countCompletedHabitsOnDate = (key: string, stepsOnDay: number): number => {
    let manualCount = 0;
    for (const h of habits) {
      if (!h.isActive) continue;
      if (h.goalSteps !== null && h.goalSteps > 0) {
        if (stepsOnDay >= h.goalSteps) manualCount += 1;
      } else if (completedSet.has(`${h.id}:${key}`)) {
        manualCount += 1;
      }
    }
    return Math.max(manualCount, checkInsByDate.get(key) ?? 0);
  };

  // --- 1. WEEKLY (last 7 days + prior 7 days comparison) ---
  const weeklyDays: DailyInsightPoint[] = [];
  let weeklySteps = 0;
  let weeklyActiveDays = 0;
  let weeklyGoalDays = 0;
  let weeklyCheckIns = 0;
  let weeklyWorkoutMins = 0;
  let weeklyBest = { label: '—', steps: 0 };

  for (let i = 6; i >= 0; i--) {
    const d = addDays(now, -i);
    const key = currentDateKey(d);
    const steps = dailyStepsHistory[key] ?? 0;
    const goalMet = steps >= targetGoal;
    const checkIns = countCompletedHabitsOnDate(key, steps);
    const workoutMins = workoutMinsByDate.get(key) ?? 0;
    const shortLabel = d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3);
    const fullLabel = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

    weeklyDays.push({ key, shortLabel, fullLabel, steps, goalMet, checkIns, workoutMins });
    weeklySteps += steps;
    if (steps > 0) weeklyActiveDays += 1;
    if (goalMet) weeklyGoalDays += 1;
    weeklyCheckIns += checkIns;
    weeklyWorkoutMins += workoutMins;
    if (steps >= weeklyBest.steps) {
      weeklyBest = { label: fullLabel, steps };
    }
  }

  let prevWeekSteps = 0;
  for (let i = 13; i >= 7; i--) {
    const key = currentDateKey(addDays(now, -i));
    prevWeekSteps += dailyStepsHistory[key] ?? 0;
  }

  const weeklyDelta =
    prevWeekSteps > 0 ? Math.round(((weeklySteps - prevWeekSteps) / prevWeekSteps) * 100) : null;

  // --- 2. MONTHLY (last 30 days + prior 30 days comparison) ---
  const monthlyDays: DailyInsightPoint[] = [];
  let monthlySteps = 0;
  let monthlyActiveDays = 0;
  let monthlyGoalDays = 0;
  let monthlyCheckIns = 0;
  let monthlyWorkoutMins = 0;
  let monthlyBest = { label: '—', steps: 0 };

  for (let i = 29; i >= 0; i--) {
    const d = addDays(now, -i);
    const key = currentDateKey(d);
    const steps = dailyStepsHistory[key] ?? 0;
    const goalMet = steps >= targetGoal;
    const checkIns = countCompletedHabitsOnDate(key, steps);
    const workoutMins = workoutMinsByDate.get(key) ?? 0;
    const shortLabel = String(d.getDate());
    const fullLabel = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

    monthlyDays.push({ key, shortLabel, fullLabel, steps, goalMet, checkIns, workoutMins });
    monthlySteps += steps;
    if (steps > 0) monthlyActiveDays += 1;
    if (goalMet) monthlyGoalDays += 1;
    monthlyCheckIns += checkIns;
    monthlyWorkoutMins += workoutMins;
    if (steps >= monthlyBest.steps) {
      monthlyBest = { label: fullLabel, steps };
    }
  }

  const weekBuckets: MonthlyWeekBucket[] = [
    { label: 'Wk 1', steps: 0, goalDays: 0 },
    { label: 'Wk 2', steps: 0, goalDays: 0 },
    { label: 'Wk 3', steps: 0, goalDays: 0 },
    { label: 'Wk 4', steps: 0, goalDays: 0 }
  ];
  monthlyDays.forEach((pt, idx) => {
    const bucketIdx = Math.min(3, Math.floor((idx * 4) / 30));
    weekBuckets[bucketIdx].steps += pt.steps;
    if (pt.goalMet) weekBuckets[bucketIdx].goalDays += 1;
  });

  let prevMonthSteps = 0;
  for (let i = 59; i >= 30; i--) {
    const key = currentDateKey(addDays(now, -i));
    prevMonthSteps += dailyStepsHistory[key] ?? 0;
  }

  const monthlyDelta =
    prevMonthSteps > 0 ? Math.round(((monthlySteps - prevMonthSteps) / prevMonthSteps) * 100) : null;

  // --- 3. YEARLY (12 calendar months of currentYear) ---
  const yearlyMonths: YearlyMonthPoint[] = MONTH_NAMES.map((monthLabel, monthIndex) => ({
    monthIndex,
    monthLabel,
    steps: 0,
    activeDays: 0,
    goalDays: 0,
    checkIns: 0,
    workoutMins: 0,
    isCurrentMonth: monthIndex === currentMonth
  }));

  for (const [dateKey, steps] of Object.entries(dailyStepsHistory)) {
    const [yStr, mStr] = dateKey.split('-');
    const y = Number(yStr);
    const m = Number(mStr) - 1;
    if (y === currentYear && m >= 0 && m < 12) {
      yearlyMonths[m].steps += steps;
      if (steps > 0) yearlyMonths[m].activeDays += 1;
      if (steps >= targetGoal) yearlyMonths[m].goalDays += 1;
    }
  }

  for (const c of completions) {
    if (!c.completed) continue;
    const [yStr, mStr] = c.dateKey.split('-');
    const y = Number(yStr);
    const m = Number(mStr) - 1;
    if (y === currentYear && m >= 0 && m < 12) {
      yearlyMonths[m].checkIns += 1;
    }
  }

  for (const w of workouts) {
    const d = new Date(w.timestamp);
    if (d.getFullYear() === currentYear) {
      const m = d.getMonth();
      yearlyMonths[m].workoutMins += w.minutes;
    }
  }

  const yearlyTotalSteps = yearlyMonths.reduce((acc, m) => acc + m.steps, 0);
  const yearlyActiveDays = yearlyMonths.reduce((acc, m) => acc + m.activeDays, 0);
  const yearlyGoalDays = yearlyMonths.reduce((acc, m) => acc + m.goalDays, 0);
  const yearlyCheckIns = yearlyMonths.reduce((acc, m) => acc + m.checkIns, 0);
  const yearlyWorkoutMins = yearlyMonths.reduce((acc, m) => acc + m.workoutMins, 0);
  const monthsElapsed = Math.max(1, currentMonth + 1);
  const peakMonthObj = yearlyMonths.reduce(
    (best, cur) => (cur.steps >= best.steps ? cur : best),
    yearlyMonths[0]
  );

  // --- 4. HABIT CONSISTENCY (30-day window + all-time streaks) ---
  const activeHabits = habits.filter((h) => h.isActive);
  const habitRows: HabitConsistencyRow[] = activeHabits.map((h) => {
    let completedDays30 = 0;
    for (let i = 0; i < 30; i++) {
      const key = currentDateKey(addDays(now, -i));
      const stepsOnDay = dailyStepsHistory[key] ?? 0;
      const done =
        h.goalSteps !== null && h.goalSteps > 0
          ? stepsOnDay >= h.goalSteps
          : completedSet.has(`${h.id}:${key}`);
      if (done) completedDays30 += 1;
    }
    return {
      id: h.id,
      name: h.name,
      completedDays30,
      rate30: Math.round((completedDays30 / 30) * 100),
      currentStreak: StreakUtils.currentStreak(completions, h.id),
      bestStreak: StreakUtils.bestStreak(completions, h.id)
    };
  });

  const bestStreakOverall =
    habitRows.length > 0 ? Math.max(...habitRows.map((r) => r.bestStreak), 0) : 0;
  const overallRate30 =
    habitRows.length > 0
      ? Math.round(habitRows.reduce((sum, r) => sum + r.rate30, 0) / habitRows.length)
      : 0;
  const totalCheckInsAllTime =
    completions.filter((c) => c.completed).length +
    (stepHabits.length > 0 ? yearlyGoalDays : 0);

  // --- 5. WORKOUT OUTPUT ---
  const workoutMap = new Map<string, WorkoutTypeRow>();
  let totalWorkoutMinutes = 0;
  let totalWorkoutCalories = 0;

  for (const w of workouts) {
    totalWorkoutMinutes += w.minutes;
    totalWorkoutCalories += w.caloriesBurned ?? 0;
    const existing = workoutMap.get(w.type);
    if (existing) {
      existing.count += 1;
      existing.totalMinutes += w.minutes;
      existing.totalCalories += w.caloriesBurned ?? 0;
    } else {
      workoutMap.set(w.type, {
        type: w.type,
        count: 1,
        totalMinutes: w.minutes,
        totalCalories: w.caloriesBurned ?? 0
      });
    }
  }

  const byType = Array.from(workoutMap.values()).sort((a, b) => b.totalMinutes - a.totalMinutes);

  const toKm = (steps: number) => ((steps * strideLengthCm) / 100000).toFixed(1);
  const toKcal = (steps: number) => Math.round(steps * 0.04);

  return {
    weekly: {
      days: weeklyDays,
      totalSteps: weeklySteps,
      avgSteps: Math.round(weeklySteps / 7),
      activeDays: weeklyActiveDays,
      goalDays: weeklyGoalDays,
      distanceKm: toKm(weeklySteps),
      calories: toKcal(weeklySteps),
      totalCheckIns: weeklyCheckIns,
      totalWorkoutMins: weeklyWorkoutMins,
      deltaPercent: weeklyDelta,
      bestDay: weeklyBest
    },
    monthly: {
      days: monthlyDays,
      weekBuckets,
      totalSteps: monthlySteps,
      avgSteps: Math.round(monthlySteps / 30),
      activeDays: monthlyActiveDays,
      goalDays: monthlyGoalDays,
      distanceKm: toKm(monthlySteps),
      calories: toKcal(monthlySteps),
      totalCheckIns: monthlyCheckIns,
      totalWorkoutMins: monthlyWorkoutMins,
      deltaPercent: monthlyDelta,
      bestDay: monthlyBest
    },
    yearly: {
      year: currentYear,
      months: yearlyMonths,
      totalSteps: yearlyTotalSteps,
      avgMonthlySteps: Math.round(yearlyTotalSteps / monthsElapsed),
      activeDays: yearlyActiveDays,
      goalDays: yearlyGoalDays,
      distanceKm: toKm(yearlyTotalSteps),
      calories: toKcal(yearlyTotalSteps),
      totalCheckIns: yearlyCheckIns,
      totalWorkoutMins: yearlyWorkoutMins,
      peakMonth: { label: peakMonthObj.monthLabel, steps: peakMonthObj.steps }
    },
    habitStats: {
      rows: habitRows,
      bestStreak: bestStreakOverall,
      overallRate30,
      totalCheckIns: totalCheckInsAllTime
    },
    workoutStats: {
      byType,
      totalSessions: workouts.length,
      totalMinutes: totalWorkoutMinutes,
      totalCalories: totalWorkoutCalories,
      avgMinutes: workouts.length > 0 ? Math.round(totalWorkoutMinutes / workouts.length) : 0
    }
  };
}
