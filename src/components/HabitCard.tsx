import React from 'react';
import { Habit } from '../types';
import { useHabit } from '../context/HabitContext';
import { ACCENT_THEMES } from '../utils/themeUtils';
import { Check, Trash2 } from 'lucide-react';

interface HabitCardProps {
  habit: Habit;
  completed: boolean;
  currentStreak: number;
  bestStreak: number;
  onToggle: () => void;
  onDelete: () => void;
  variant?: 'stone' | 'vermilion';
}

export const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  completed,
  currentStreak,
  bestStreak,
  onToggle,
  onDelete,
  variant = 'stone'
}) => {
  const { settings } = useHabit();
  const currentAccent = ACCENT_THEMES[settings.accentColor];
  const isStepHabit = habit.goalSteps !== null;
  const isVermilion = variant === 'vermilion';

  return (
    <div
      className={`py-4 border-b transition-colors ${
        isVermilion
          ? 'border-[#0A0A0A]/15 dark:border-white/12'
          : 'border-[#0A0A0A]/12 dark:border-white/12'
      }`}
    >
      <div className="flex items-center justify-between gap-4">
        {/* Left: Habit Name & Clean Unboxed Metadata */}
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2.5">
            <h3
              className={`text-base font-semibold tracking-tight truncate ${
                isVermilion
                  ? 'text-[#0A0A0A] dark:text-[#F2F0EB]'
                  : 'text-[#0A0A0A] dark:text-[#F2F0EB]'
              }`}
            >
              {habit.name}
            </h3>
          </div>

          <div
            className={`mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums ${
              isVermilion
                ? 'text-[#0A0A0A]/65 dark:text-white/55'
                : 'text-[#0A0A0A]/55 dark:text-white/50'
            }`}
          >
            <span>
              {isStepHabit ? `${habit.goalSteps?.toLocaleString()} steps/day` : 'Daily habit'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Streak {currentStreak}d</span>
            <span aria-hidden="true">·</span>
            <span>Best {bestStreak}d</span>
          </div>
        </div>

        {/* Right: Tactile Action Circle / Status + Delete */}
        <div className="flex items-center gap-1.5 shrink-0">
          {!isStepHabit ? (
            <button
              onClick={onToggle}
              aria-label={completed ? `Mark ${habit.name} incomplete` : `Mark ${habit.name} done`}
              className={`min-h-[44px] px-4 rounded-full text-xs font-semibold tracking-tight transition-all duration-150 cursor-pointer flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
                completed
                  ? 'bg-[#0A0A0A] text-[#F2F0EB] dark:bg-[#F2F0EB] dark:text-[#0A0A0A]'
                  : isVermilion
                  ? 'bg-[#0A0A0A]/12 hover:bg-[#0A0A0A] text-[#0A0A0A] hover:text-[#EB462B] dark:bg-white/10 dark:text-white dark:hover:bg-white dark:hover:text-[#0A0A0A]'
                  : `${currentAccent.bgClass} ${currentAccent.hoverBgClass} text-white`
              }`}
            >
              {completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
              <span>{completed ? 'Done' : 'Mark done'}</span>
            </button>
          ) : (
            <span
              className={`min-h-[44px] px-3 flex items-center text-xs font-semibold tracking-tight whitespace-nowrap ${
                completed
                  ? isVermilion
                    ? 'text-[#0A0A0A] dark:text-emerald-400'
                    : 'text-[#058C52] dark:text-emerald-400'
                  : isVermilion
                  ? 'text-[#0A0A0A]/60 dark:text-white/50'
                  : 'text-[#0A0A0A]/55 dark:text-white/50'
              }`}
            >
              {completed ? 'Achieved' : 'In progress'}
            </span>
          )}

          <button
            onClick={onDelete}
            aria-label={`Delete ${habit.name}`}
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
              isVermilion
                ? 'text-[#0A0A0A]/45 hover:text-[#0A0A0A] dark:text-white/40 dark:hover:text-white'
                : 'text-[#0A0A0A]/35 hover:text-[#FA2A0A] dark:text-white/35 dark:hover:text-[#FF4B2B]'
            }`}
            title="Delete habit"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
