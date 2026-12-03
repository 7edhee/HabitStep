import React, { useState } from 'react';
import { useHabit } from '../context/HabitContext';
import { currentDateKey } from '../utils/dateUtils';
import { StreakUtils } from '../utils/streakUtils';
import { HabitCard } from '../components/HabitCard';
import { AddHabitDialog } from '../components/AddHabitDialog';
import { SectionFooter } from '../components/SectionFooter';
import { ACCENT_THEMES } from '../utils/themeUtils';
import { Plus } from 'lucide-react';

interface HabitsScreenProps {
  onGoToToday: () => void;
}

type HabitFilter = 'all' | 'pending' | 'done';

export const HabitsScreen: React.FC<HabitsScreenProps> = () => {
  const {
    habits,
    completions,
    toggleCompletion,
    deleteHabit,
    isHabitCompletedToday,
    settings
  } = useHabit();

  const currentAccent = ACCENT_THEMES[settings.accentColor];
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [filter, setFilter] = useState<HabitFilter>('all');
  const todayKey = currentDateKey();

  const completedCount = habits.filter((h) => isHabitCompletedToday(h)).length;
  const pendingCount = habits.length - completedCount;

  const filteredHabits = habits.filter((h) => {
    const done = isHabitCompletedToday(h);
    if (filter === 'pending') return !done;
    if (filter === 'done') return done;
    return true;
  });

  const filterTabs: { id: HabitFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: habits.length },
    { id: 'pending', label: 'Pending', count: pendingCount },
    { id: 'done', label: 'Done', count: completedCount }
  ];

  return (
    <div className="pb-28 bg-[#E2E0DA] dark:bg-[#121212] min-h-full">
      {/* Vermilion Architectural Header Band */}
      <div className="bg-[#EB462B] dark:bg-[#191210] text-[#0A0A0A] dark:text-[#F2F0EB] px-6 pt-6 pb-6 border-b border-[#0A0A0A]/15 dark:border-white/15">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-[0.95] text-balance">
              My
              <br />
              Habits
            </h1>
            <p className="mt-2.5 text-xs font-medium text-[#0A0A0A]/65 dark:text-white/55 tabular-nums">
              Track daily routines · {completedCount} of {habits.length} completed today
            </p>
          </div>

          <button
            onClick={() => setShowAddHabit(true)}
            aria-label="Add new habit"
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#0A0A0A] text-[#EB462B] dark:bg-[#F2F0EB] dark:text-[#0A0A0A] flex items-center justify-center shrink-0 transition-transform hover:scale-105 active:scale-90 cursor-pointer"
          >
            <Plus className="w-6 h-6 stroke-[2]" />
          </button>
        </div>
      </div>

      {/* Interactive Hairline Filter Bar */}
      {habits.length > 0 && (
        <div className="grid grid-cols-3 border-b border-[#0A0A0A]/15 dark:border-white/15 px-4">
          {filterTabs.map((item) => {
            const isActive = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`min-h-[44px] text-xs font-semibold tabular-nums flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? `${currentAccent.textClass} ${currentAccent.borderClass}`
                    : 'border-transparent text-[#0A0A0A]/55 dark:text-white/50 hover:text-[#0A0A0A] dark:hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                <span className="opacity-65">{item.count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Hairline Habits List */}
      <div className="px-6 py-4">
        {habits.length === 0 ? (
          <div className="py-14 text-center space-y-4">
            <p className="text-sm text-[#0A0A0A]/60 dark:text-white/55">
              No habits yet. Create a daily routine or step goal.
            </p>
            <button
              onClick={() => setShowAddHabit(true)}
              className={`min-h-[44px] px-6 rounded-full ${currentAccent.bgClass} ${currentAccent.hoverBgClass} text-white text-xs font-semibold cursor-pointer transition-colors`}
            >
              Add First Habit
            </button>
          </div>
        ) : filteredHabits.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-xs text-[#0A0A0A]/55 dark:text-white/50">
              No {filter} habits right now.
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`min-h-[44px] px-4 text-xs font-semibold ${currentAccent.textClass} hover:underline cursor-pointer`}
            >
              Show all habits
            </button>
          </div>
        ) : (
          <div>
            {filteredHabits.map((habit) => {
              const completed = isHabitCompletedToday(habit);
              const currentStreak = StreakUtils.currentStreak(completions, habit.id);
              const bestStreak = StreakUtils.bestStreak(completions, habit.id);

              return (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  completed={completed}
                  currentStreak={currentStreak}
                  bestStreak={bestStreak}
                  onToggle={() => toggleCompletion(habit.id, todayKey)}
                  onDelete={() => deleteHabit(habit.id)}
                />
              );
            })}
          </div>
        )}
      </div>

      <SectionFooter />

      {showAddHabit && <AddHabitDialog onDismiss={() => setShowAddHabit(false)} />}
    </div>
  );
};
