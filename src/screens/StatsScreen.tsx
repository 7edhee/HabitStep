import React, { useState } from 'react';
import { useHabit } from '../context/HabitContext';
import { StreakUtils } from '../utils/streakUtils';
import { currentDateKey, addDays } from '../utils/dateUtils';
import { ACCENT_THEMES } from '../utils/themeUtils';
import { SectionFooter } from '../components/SectionFooter';
import { RotateCcw } from 'lucide-react';

export const StatsScreen: React.FC = () => {
  const {
    habits,
    completions,
    workouts,
    stepsToday,
    stepGoal,
    dailyStepsHistory,
    resetToDefaultData,
    settings
  } = useHabit();

  const currentAccent = ACCENT_THEMES[settings.accentColor];
  const [selectedDayKey, setSelectedDayKey] = useState<string>(currentDateKey());

  const bestStreak =
    habits.length > 0
      ? Math.max(...habits.map((h) => StreakUtils.bestStreak(completions, h.id)), 0)
      : 0;

  const totalCheckIns = completions.filter((c) => c.completed).length;
  const totalWorkouts = workouts.length;
  const totalMinutes = workouts.reduce((sum, w) => sum + w.minutes, 0);
  const totalCalories = workouts.reduce((sum, w) => sum + (w.caloriesBurned ?? 0), 0);

  const today = new Date();
  const past7Days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, -(6 - i));
    const key = currentDateKey(d);
    const daySteps = dailyStepsHistory[key] ?? 0;
    const dayLabel = d.toLocaleDateString(undefined, { weekday: 'narrow' });
    const fullLabel = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    return {
      key,
      dayLabel,
      fullLabel,
      steps: daySteps,
      isToday: i === 6
    };
  });

  const maxStepsIn7Days = Math.max(...past7Days.map((d) => d.steps), stepGoal, 1000);
  const selectedDay = past7Days.find((d) => d.key === selectedDayKey) ?? past7Days[past7Days.length - 1];
  const selectedPercent = Math.round((selectedDay.steps / Math.max(1, stepGoal)) * 100);
  const selectedDistanceKm = ((selectedDay.steps * settings.strideLengthCm) / 100000).toFixed(2);

  return (
    <div className="pb-28 bg-[#E2E0DA] dark:bg-[#121212] min-h-full text-[#0A0A0A] dark:text-[#F2F0EB]">
      {/* Header */}
      <div className="px-6 pt-6 pb-5 border-b border-[#0A0A0A]/15 dark:border-white/15">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-[0.95] text-balance">
          Activity
          <br />
          Statistics
        </h1>
        <p className="mt-2.5 text-xs font-medium text-[#0A0A0A]/55 dark:text-white/50">
          7-day step volume, workout totals, and streak records.
        </p>
      </div>

      {/* Key Metrics Hairline Grid */}
      <div className="grid grid-cols-2 border-b border-[#0A0A0A]/15 dark:border-white/15">
        <div className="px-6 py-5 border-r border-b border-[#0A0A0A]/15 dark:border-white/15">
          <span className="text-xs font-medium text-[#0A0A0A]/50 dark:text-white/45 block">
            Steps Today
          </span>
          <span className="mt-2 block text-4xl sm:text-5xl font-light tracking-tighter tabular-nums">
            {stepsToday.toLocaleString()}
          </span>
        </div>

        <div className="px-6 py-5 border-b border-[#0A0A0A]/15 dark:border-white/15">
          <span className="text-xs font-medium text-[#0A0A0A]/50 dark:text-white/45 block">
            Best Streak
          </span>
          <span className="mt-2 block text-4xl sm:text-5xl font-light tracking-tighter tabular-nums">
            {bestStreak}<span className="text-lg ml-1 text-[#0A0A0A]/50 dark:text-white/45">d</span>
          </span>
        </div>

        <div className="px-6 py-5 border-r border-[#0A0A0A]/15 dark:border-white/15">
          <span className="text-xs font-medium text-[#0A0A0A]/50 dark:text-white/45 block">
            Check-ins
          </span>
          <span className="mt-2 block text-4xl sm:text-5xl font-light tracking-tighter tabular-nums">
            {totalCheckIns}
          </span>
        </div>

        <div className="px-6 py-5">
          <span className="text-xs font-medium text-[#0A0A0A]/50 dark:text-white/45 block">
            Workouts
          </span>
          <span className="mt-2 block text-4xl sm:text-5xl font-light tracking-tighter tabular-nums">
            {totalWorkouts}
          </span>
        </div>
      </div>

      {/* Interactive 7-Day Activity Bar Chart */}
      <section className="px-6 py-6 border-b border-[#0A0A0A]/15 dark:border-white/15">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="text-base font-semibold tracking-tight">Last 7 Days</h2>
          <span className="text-xs text-[#0A0A0A]/50 dark:text-white/45 tabular-nums">
            Target {stepGoal.toLocaleString()}
          </span>
        </div>

        <div className="flex items-end justify-between gap-2 h-36 pt-4">
          {past7Days.map((item) => {
            const heightPercent = Math.max(8, Math.round((item.steps / maxStepsIn7Days) * 100));
            const isSelected = selectedDay.key === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSelectedDayKey(item.key)}
                aria-label={`${item.fullLabel}: ${item.steps.toLocaleString()} steps`}
                className="flex-1 min-h-[44px] flex flex-col items-center gap-2 h-full justify-end cursor-pointer group focus:outline-none"
              >
                <span className="text-[11px] text-[#0A0A0A]/55 dark:text-white/50 tabular-nums font-medium">
                  {item.steps > 0 ? (item.steps > 999 ? `${(item.steps / 1000).toFixed(1)}k` : item.steps) : '0'}
                </span>
                <div
                  className={`w-full bg-[#0A0A0A]/8 dark:bg-white/8 h-full max-h-24 flex items-end transition-transform group-active:scale-95 ${
                    isSelected ? 'ring-1 ring-[#0A0A0A]/45 dark:ring-white/45' : ''
                  }`}
                >
                  <div
                    className={`w-full transition-all duration-300 ${
                      isSelected || item.isToday
                        ? currentAccent.bgClass
                        : item.steps >= stepGoal
                        ? 'bg-[#0A0A0A] dark:bg-[#F2F0EB]'
                        : 'bg-[#0A0A0A]/30 dark:bg-white/30'
                    }`}
                    style={{ height: `${heightPercent}%` }}
                  />
                </div>
                <span
                  className={`text-xs font-semibold ${
                    isSelected || item.isToday ? currentAccent.textClass : 'text-[#0A0A0A]/60 dark:text-white/50'
                  }`}
                >
                  {item.dayLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Day Inspection Strip */}
        <div className="mt-4 pt-3 border-t border-[#0A0A0A]/12 dark:border-white/12 flex items-center justify-between text-xs tabular-nums">
          <span className="font-semibold text-[#0A0A0A] dark:text-[#F2F0EB]">
            {selectedDay.isToday ? `Today (${selectedDay.fullLabel})` : selectedDay.fullLabel}
          </span>
          <span className="text-[#0A0A0A]/65 dark:text-white/60">
            {selectedDay.steps.toLocaleString()} steps · {selectedDistanceKm} km · {selectedPercent}%
          </span>
        </div>
      </section>

      {/* Workout Summary Rows */}
      <section className="px-6 py-5 border-b border-[#0A0A0A]/15 dark:border-white/15">
        <h2 className="text-base font-semibold tracking-tight pb-3 border-b border-[#0A0A0A]/12 dark:border-white/12">
          Workout Totals
        </h2>
        <div className="divide-y divide-[#0A0A0A]/12 dark:divide-white/12 text-sm tabular-nums">
          <div className="py-3.5 flex items-center justify-between">
            <span className="text-xs text-[#0A0A0A]/60 dark:text-white/55">Active Time</span>
            <span className="text-2xl font-light tracking-tight">{totalMinutes} min</span>
          </div>
          <div className="py-3.5 flex items-center justify-between">
            <span className="text-xs text-[#0A0A0A]/60 dark:text-white/55">Calories Burned</span>
            <span className="text-2xl font-light tracking-tight">{totalCalories.toLocaleString()} kcal</span>
          </div>
        </div>
      </section>

      {/* Reset Demo Data */}
      <div className="px-6 py-6 flex justify-start">
        <button
          onClick={() => {
            if (window.confirm('Reset sample data to initial state?')) {
              resetToDefaultData();
            }
          }}
          className="min-h-[44px] text-xs font-medium text-[#0A0A0A]/55 dark:text-white/50 hover:text-[#0A0A0A] dark:hover:text-white flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Demo Data</span>
        </button>
      </div>

      <SectionFooter />
    </div>
  );
};
