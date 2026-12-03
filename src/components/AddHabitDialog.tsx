import React, { useState } from 'react';
import { useHabit } from '../context/HabitContext';
import { ACCENT_THEMES } from '../utils/themeUtils';
import { X } from 'lucide-react';

interface AddHabitDialogProps {
  onDismiss: () => void;
}

export const AddHabitDialog: React.FC<AddHabitDialogProps> = ({ onDismiss }) => {
  const { addHabit, settings } = useHabit();
  const currentAccent = ACCENT_THEMES[settings.accentColor];
  const [name, setName] = useState('');
  const [goalText, setGoalText] = useState('');

  const quickPresets = [
    { label: 'Walk 10k Steps', name: 'Walk 10,000 steps', goal: '10000' },
    { label: 'Walk 6k Steps', name: 'Daily 6,000 steps', goal: '6000' },
    { label: 'Drink 2L Water', name: 'Drink 2L Water', goal: '' },
    { label: 'Meditate 10m', name: 'Morning Meditation', goal: '' },
    { label: 'Read 20m', name: 'Read Book 20m', goal: '' }
  ];

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length > 0) {
      const parsedGoal = parseInt(goalText.trim(), 10);
      const goal = !isNaN(parsedGoal) && parsedGoal > 0 ? parsedGoal : null;
      addHabit(trimmed, goal);
      onDismiss();
    }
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
          <h2 className="text-xl font-semibold tracking-tight">New Habit</h2>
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
              Habit Name
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder="e.g. Morning Walk, Read, Meditate"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`w-full bg-transparent border-b border-[#0A0A0A]/25 dark:border-white/25 py-2 text-sm font-medium focus:outline-none ${currentAccent.ringClass} placeholder:text-[#0A0A0A]/35 dark:placeholder:text-white/30`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55 mb-1.5">
              Daily Step Goal (optional)
            </label>
            <input
              type="number"
              min="0"
              step="100"
              placeholder="e.g. 5000 (blank for manual check-in)"
              value={goalText}
              onChange={(e) => setGoalText(e.target.value)}
              className={`w-full bg-transparent border-b border-[#0A0A0A]/25 dark:border-white/25 py-2 text-sm font-medium tabular-nums focus:outline-none ${currentAccent.ringClass} placeholder:text-[#0A0A0A]/35 dark:placeholder:text-white/30`}
            />
            <p className="text-[11px] text-[#0A0A0A]/50 dark:text-white/45 mt-1.5">
              Step habits complete automatically once daily steps reach the target.
            </p>
          </div>

          {/* Quick Suggestions */}
          <div>
            <span className="block text-[11px] font-medium text-[#0A0A0A]/50 dark:text-white/45 mb-2">
              Quick Suggestions
            </span>
            <div className="flex flex-wrap gap-2">
              {quickPresets.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setName(preset.name);
                    setGoalText(preset.goal);
                  }}
                  className="px-3 py-1.5 text-xs font-medium border border-[#0A0A0A]/20 dark:border-white/20 hover:bg-[#0A0A0A] hover:text-[#F2F0EB] dark:hover:bg-[#F2F0EB] dark:hover:text-[#0A0A0A] transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Buttons */}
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
              disabled={!name.trim()}
              className={`min-h-[44px] px-6 rounded-full text-xs font-semibold text-white ${currentAccent.bgClass} ${currentAccent.hoverBgClass} disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer`}
            >
              Add Habit
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
