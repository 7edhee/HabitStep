import { HabitCompletion } from '../types';
import { currentDateKey, parseDateKey, addDays, getEpochDay } from './dateUtils';

/**
 * Port of StreakUtils from Kotlin Android HabitStep:
 * Calculates current streak and best streak based on habit completions.
 */
export const StreakUtils = {
  currentStreak(completions: HabitCompletion[], habitId: number): number {
    const dates = new Set(
      completions
        .filter((c) => c.habitId === habitId && c.completed)
        .map((c) => c.dateKey)
    );

    let currentDate = new Date();
    let currentKey = currentDateKey(currentDate);

    // If today is not in completed dates, start checking from yesterday
    if (!dates.has(currentKey)) {
      currentDate = addDays(currentDate, -1);
      currentKey = currentDateKey(currentDate);
    }

    let streak = 0;
    while (dates.has(currentKey)) {
      streak++;
      currentDate = addDays(currentDate, -1);
      currentKey = currentDateKey(currentDate);
    }

    return streak;
  },

  bestStreak(completions: HabitCompletion[], habitId: number): number {
    const completedDateKeys = completions
      .filter((c) => c.habitId === habitId && c.completed)
      .map((c) => c.dateKey);

    // Get sorted unique dates
    const uniqueSorted = Array.from(new Set(completedDateKeys)).sort();

    let best = 0;
    let run = 0;
    let previousEpochDay: number | null = null;

    for (const key of uniqueSorted) {
      const epochDay = getEpochDay(key);
      if (previousEpochDay !== null && previousEpochDay + 1 === epochDay) {
        run = run + 1;
      } else {
        run = 1;
      }
      if (run > best) {
        best = run;
      }
      previousEpochDay = epochDay;
    }

    return best;
  }
};
