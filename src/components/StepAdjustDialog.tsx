import React, { useState } from 'react';
import { useHabit } from '../context/HabitContext';
import { ACCENT_THEMES } from '../utils/themeUtils';
import { X, Play, Pause } from 'lucide-react';

interface StepAdjustDialogProps {
  onDismiss: () => void;
}

export const StepAdjustDialog: React.FC<StepAdjustDialogProps> = ({ onDismiss }) => {
  const {
    stepsToday,
    setSteps,
    stepGoal,
    setStepGoal,
    isSimulatingSteps,
    toggleStepSimulation,
    settings
  } = useHabit();

  const currentAccent = ACCENT_THEMES[settings.accentColor];
  const [customSteps, setCustomSteps] = useState(stepsToday.toString());
  const [customGoal, setCustomGoal] = useState(stepGoal.toString());

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const count = parseInt(customSteps, 10);
    if (!isNaN(count)) {
      setSteps(count);
    }
    const goal = parseInt(customGoal, 10);
    if (!isNaN(goal) && goal > 0) {
      setStepGoal(goal);
    }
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
        <div className="px-6 pt-5 pb-4 border-b border-[#0A0A0A]/15 dark:border-white/15 flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-tight">Step Counter</h2>
          <button
            onClick={onDismiss}
            aria-label="Close dialog"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#0A0A0A]/60 dark:text-white/60 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="px-6 py-5 space-y-5">
          <div>
            <label className="block text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55 mb-1">
              Today&apos;s Steps
            </label>
            <input
              type="number"
              min="0"
              value={customSteps}
              onChange={(e) => setCustomSteps(e.target.value)}
              className={`w-full bg-transparent border-b border-[#0A0A0A]/25 dark:border-white/25 py-2 text-3xl font-light tabular-nums focus:outline-none ${currentAccent.ringClass}`}
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#0A0A0A]/55 dark:text-white/50 mb-2">
              Quick Add Steps
            </span>
            <div className="grid grid-cols-4 border border-[#0A0A0A]/20 dark:border-white/20">
              {[250, 500, 1000, 2500].map((num, idx) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    const current = parseInt(customSteps, 10) || 0;
                    setCustomSteps((current + num).toString());
                  }}
                  className={`min-h-[44px] text-xs font-semibold tabular-nums hover:bg-[#0A0A0A] hover:text-[#F2F0EB] dark:hover:bg-[#F2F0EB] dark:hover:text-[#0A0A0A] transition-colors cursor-pointer ${
                    idx < 3 ? 'border-r border-[#0A0A0A]/20 dark:border-white/20' : ''
                  }`}
                >
                  +{num}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55 mb-1">
              Daily Step Goal
            </label>
            <input
              type="number"
              min="500"
              step="500"
              value={customGoal}
              onChange={(e) => setCustomGoal(e.target.value)}
              className={`w-full bg-transparent border-b border-[#0A0A0A]/25 dark:border-white/25 py-2 text-lg font-light tabular-nums focus:outline-none ${currentAccent.ringClass}`}
            />
          </div>

          {/* Live sensor simulation toggle */}
          <div className="py-3 border-y border-[#0A0A0A]/15 dark:border-white/15 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold">Live Step Simulator</p>
              <p className="text-[11px] text-[#0A0A0A]/55 dark:text-white/50">Simulates real-time walking steps</p>
            </div>
            <button
              type="button"
              onClick={toggleStepSimulation}
              className={`min-h-[44px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isSimulatingSteps
                  ? 'bg-[#0A0A0A] text-[#F2F0EB] dark:bg-[#F2F0EB] dark:text-[#0A0A0A]'
                  : `${currentAccent.bgClass} ${currentAccent.hoverBgClass} text-white`
              }`}
            >
              {isSimulatingSteps ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start</span>
                </>
              )}
            </button>
          </div>

          <div className="pt-1 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[44px] px-4 text-xs font-semibold text-[#0A0A0A]/65 dark:text-white/65 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`min-h-[44px] px-6 rounded-full text-xs font-semibold text-white ${currentAccent.bgClass} ${currentAccent.hoverBgClass} cursor-pointer`}
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
