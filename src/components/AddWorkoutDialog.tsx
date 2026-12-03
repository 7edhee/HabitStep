import React, { useState } from 'react';
import { useHabit } from '../context/HabitContext';
import { ACCENT_THEMES } from '../utils/themeUtils';
import { X } from 'lucide-react';

interface AddWorkoutDialogProps {
  onDismiss: () => void;
}

const COMMON_WORKOUTS = [
  { type: 'RUNNING', calPerMin: 10 },
  { type: 'WALKING', calPerMin: 4.5 },
  { type: 'CYCLING', calPerMin: 8 },
  { type: 'SWIMMING', calPerMin: 9 },
  { type: 'HIIT', calPerMin: 11 },
  { type: 'YOGA', calPerMin: 4 },
  { type: 'WEIGHT TRAINING', calPerMin: 6 }
];

export const AddWorkoutDialog: React.FC<AddWorkoutDialogProps> = ({ onDismiss }) => {
  const { addWorkout, settings } = useHabit();
  const currentAccent = ACCENT_THEMES[settings.accentColor];
  const [type, setType] = useState('RUNNING');
  const [minutesText, setMinutesText] = useState('30');
  const [caloriesText, setCaloriesText] = useState('');

  const handleEstimateCalories = () => {
    const mins = parseInt(minutesText, 10) || 30;
    const found = COMMON_WORKOUTS.find(
      (w) => w.type.toLowerCase() === type.trim().toLowerCase()
    );
    const rate = found ? found.calPerMin : 7;
    const estimated = Math.round(mins * rate);
    setCaloriesText(estimated.toString());
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const minutes = parseInt(minutesText, 10) || 30;
    const parsedCal = parseInt(caloriesText, 10);
    const calories = !isNaN(parsedCal) && parsedCal > 0 ? parsedCal : null;

    addWorkout(type.trim().toUpperCase(), minutes, calories);
    onDismiss();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onDismiss}
    >
      <div
        className="bg-[#E2E0DA] dark:bg-[#141414] text-[#0A0A0A] dark:text-[#F2F0EB] w-full max-w-sm border border-[#0A0A0A]/20 dark:border-white/15 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-[#0A0A0A]/15 dark:border-white/15 flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-tight">Add Workout</h2>
          <button
            onClick={onDismiss}
            aria-label="Close dialog"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#0A0A0A]/60 dark:text-white/60 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
          <div>
            <label className="block text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55 mb-1.5">
              Activity Type
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder="e.g. RUNNING"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className={`w-full bg-transparent border-b border-[#0A0A0A]/25 dark:border-white/25 py-2 text-sm font-medium uppercase focus:outline-none ${currentAccent.ringClass}`}
            />
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {COMMON_WORKOUTS.slice(0, 5).map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => setType(item.type)}
                  className={`px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    type.toUpperCase() === item.type
                      ? `${currentAccent.bgClass} text-white`
                      : 'border border-[#0A0A0A]/20 dark:border-white/20 text-[#0A0A0A]/75 dark:text-white/75 hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5'
                  }`}
                >
                  {item.type}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55 mb-1.5">
              Duration (minutes)
            </label>
            <input
              type="number"
              min="1"
              required
              placeholder="30"
              value={minutesText}
              onChange={(e) => setMinutesText(e.target.value)}
              className={`w-full bg-transparent border-b border-[#0A0A0A]/25 dark:border-white/25 py-2 text-base font-medium tabular-nums focus:outline-none ${currentAccent.ringClass}`}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55">
                Calories Burned (optional)
              </label>
              <button
                type="button"
                onClick={handleEstimateCalories}
                className={`text-xs font-semibold ${currentAccent.textClass} hover:underline cursor-pointer`}
              >
                Estimate
              </button>
            </div>
            <input
              type="number"
              min="0"
              placeholder="e.g. 250"
              value={caloriesText}
              onChange={(e) => setCaloriesText(e.target.value)}
              className={`w-full bg-transparent border-b border-[#0A0A0A]/25 dark:border-white/25 py-2 text-base font-medium tabular-nums focus:outline-none ${currentAccent.ringClass} placeholder:text-[#0A0A0A]/35 dark:placeholder:text-white/30`}
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[44px] px-4 text-xs font-semibold text-[#0A0A0A]/65 dark:text-white/65 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!type.trim()}
              className={`min-h-[44px] px-6 rounded-full text-xs font-semibold text-white ${currentAccent.bgClass} ${currentAccent.hoverBgClass} disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer`}
            >
              Add Workout
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
