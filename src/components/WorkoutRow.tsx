import React from 'react';
import { Workout } from '../types';
import { Trash2 } from 'lucide-react';

interface WorkoutRowProps {
  workout: Workout;
  onDelete: () => void;
  variant?: 'stone' | 'vermilion';
}

export const WorkoutRow: React.FC<WorkoutRowProps> = ({
  workout,
  onDelete,
  variant = 'stone'
}) => {
  const isVermilion = variant === 'vermilion';

  return (
    <div
      className={`py-3.5 border-b flex items-center justify-between gap-4 ${
        isVermilion
          ? 'border-[#0A0A0A]/15 dark:border-white/12'
          : 'border-[#0A0A0A]/12 dark:border-white/12'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-4">
          <h4 className="text-sm font-semibold tracking-tight text-[#0A0A0A] dark:text-[#F2F0EB] truncate">
            {workout.type.charAt(0) + workout.type.slice(1).toLowerCase()}
          </h4>
          <span className="text-xl font-light tabular-nums tracking-tight text-[#0A0A0A] dark:text-[#F2F0EB] shrink-0">
            {workout.minutes}m
          </span>
        </div>
        <div
          className={`mt-0.5 text-xs tabular-nums flex items-center gap-2 ${
            isVermilion
              ? 'text-[#0A0A0A]/65 dark:text-white/55'
              : 'text-[#0A0A0A]/55 dark:text-white/50'
          }`}
        >
          <span>{workout.caloriesBurned ?? 0} kcal burned</span>
        </div>
      </div>

      <button
        onClick={onDelete}
        aria-label={`Delete ${workout.type} workout`}
        className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition-colors cursor-pointer shrink-0 ${
          isVermilion
            ? 'text-[#0A0A0A]/45 hover:text-[#0A0A0A] dark:text-white/40 dark:hover:text-white'
            : 'text-[#0A0A0A]/35 hover:text-[#FA2A0A] dark:text-white/35 dark:hover:text-[#FF4B2B]'
        }`}
        title="Delete workout"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
};
