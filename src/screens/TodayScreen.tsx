import React, { useState, useEffect, useRef } from 'react';
import { useHabit } from '../context/HabitContext';
import { currentDateKey, formatFriendlyDate, greeting } from '../utils/dateUtils';
import { StreakUtils } from '../utils/streakUtils';
import { HabitCard } from '../components/HabitCard';
import { WorkoutRow } from '../components/WorkoutRow';
import { AddWorkoutDialog } from '../components/AddWorkoutDialog';
import { StepAdjustDialog } from '../components/StepAdjustDialog';
import { CircularStepProgress } from '../components/CircularStepProgress';
import { SectionFooter } from '../components/SectionFooter';
import { ACCENT_THEMES } from '../utils/themeUtils';
import { ChevronDown, Plus, Play, Square } from 'lucide-react';

interface TodayScreenProps {
  onGoToHabits: () => void;
  onGoToSettings?: () => void;
}

const GOAL_PRESETS = [5000, 7500, 10000, 12500];

export const TodayScreen: React.FC<TodayScreenProps> = ({ onGoToHabits }) => {
  const {
    stepsToday,
    stepGoal,
    setStepGoal,
    addSteps,
    setSteps,
    habits,
    completions,
    workouts,
    deleteWorkout,
    toggleCompletion,
    deleteHabit,
    isHabitCompletedToday,
    isSimulatingSteps,
    toggleStepSimulation,
    settings
  } = useHabit();

  const currentAccent = ACCENT_THEMES[settings.accentColor];

  const [showAddWorkout, setShowAddWorkout] = useState(false);
  const [showStepAdjust, setShowStepAdjust] = useState(false);
  const [showGoalEditor, setShowGoalEditor] = useState(true);
  const [goalInput, setGoalInput] = useState<string>(stepGoal.toString());
  const [goalSavedFeedback, setGoalSavedFeedback] = useState(false);
  const [routineFeedback, setRoutineFeedback] = useState<string | null>(null);
  const goalInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setGoalInput(stepGoal.toString());
  }, [stepGoal]);

  const handleApplyGoal = (newGoalValue?: number) => {
    const val = newGoalValue !== undefined ? newGoalValue : parseInt(goalInput, 10);
    if (!isNaN(val) && val > 0) {
      setStepGoal(val);
      setGoalInput(val.toString());
      setGoalSavedFeedback(true);
      setTimeout(() => setGoalSavedFeedback(false), 2000);
    }
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleApplyGoal();
  };

  const todayKey = currentDateKey();
  const distanceKm = ((stepsToday * settings.strideLengthCm) / 100000).toFixed(2);
  const activeHabits = habits.filter((h) => h.isActive);
  const completedHabitsCount = activeHabits.filter((h) => isHabitCompletedToday(h)).length;
  const totalWorkoutMinutes = workouts.reduce((sum, w) => sum + w.minutes, 0);

  const habitRatio = activeHabits.length > 0 ? completedHabitsCount / activeHabits.length : 0;

  // FPS-throttled orbital position interpolation
  const [displayedHabitRatio, setDisplayedHabitRatio] = useState(habitRatio);
  const displayedHabitRatioRef = useRef(habitRatio);

  useEffect(() => {
    const startRatio = displayedHabitRatioRef.current;
    const endRatio = habitRatio;
    const duration =
      settings.reduceMotion || settings.animationSpeed === 'instant'
        ? 0
        : settings.animationSpeed === 'snappy'
        ? 280
        : 620;

    if (duration <= 0 || Math.abs(startRatio - endRatio) < 0.001) {
      displayedHabitRatioRef.current = endRatio;
      setDisplayedHabitRatio(endRatio);
      return;
    }

    const minFrameInterval = 1000 / Math.max(15, settings.targetFps || 60);
    const startTime = performance.now();
    let lastFrameTime = 0;
    let frameId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      if (progress < 1 && lastFrameTime > 0 && now - lastFrameTime < minFrameInterval * 0.9) {
        frameId = requestAnimationFrame(tick);
        return;
      }
      lastFrameTime = now;
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const nextRatio = startRatio + (endRatio - startRatio) * easeOut;
      displayedHabitRatioRef.current = nextRatio;
      setDisplayedHabitRatio(nextRatio);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        displayedHabitRatioRef.current = endRatio;
        setDisplayedHabitRatio(endRatio);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [habitRatio, settings.targetFps, settings.animationSpeed, settings.reduceMotion]);

  // Orbital math inside the 200x200 black circle (nested vermilion circle moves along inner perimeter)
  const orbitAngleRad = ((-135 + displayedHabitRatio * 270) * Math.PI) / 180;
  const orbitRadiusPx = 56;
  const orbitalOffsetX = Math.sin(orbitAngleRad) * orbitRadiusPx;
  const orbitalOffsetY = -Math.cos(orbitAngleRad) * orbitRadiusPx;
  const orbitalScale = 0.86 + displayedHabitRatio * 0.28;

  const manualHabits = activeHabits.filter((h) => h.goalSteps === null);
  const nextIncompleteHabit = manualHabits.find((h) => !isHabitCompletedToday(h));

  const handleOrbitalTap = () => {
    if (nextIncompleteHabit) {
      toggleCompletion(nextIncompleteHabit.id, todayKey);
      setRoutineFeedback(`Completed: ${nextIncompleteHabit.name}`);
      setTimeout(() => setRoutineFeedback(null), 2200);
    } else {
      onGoToHabits();
    }
  };

  return (
    <div className="pb-20">
      {/* PRIMARY MOBILE SCREEN 1: Warm Stone — Steps Today & Animated Donut */}
      <section className="bg-[#E2E0DA] dark:bg-[#121212] text-[#0A0A0A] dark:text-[#F2F0EB] flex flex-col justify-between border-b border-[#0A0A0A]/15 dark:border-white/15 transition-colors">
        {/* Header */}
        <div className="px-5 pt-5 pb-1 flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-[-0.03em] leading-[0.95] text-balance">
              {greeting().split(' ')[0]}
              <br />
              {greeting().split(' ').slice(1).join(' ') || 'Today'}
            </h1>
            <p className="mt-2 text-xs font-medium text-[#0A0A0A]/55 dark:text-white/50 tabular-nums">
              {formatFriendlyDate(todayKey)}
              {isSimulatingSteps
                ? ' · Simulator running'
                : settings.stepCountingMethod === 'location'
                ? ' · GPS counting'
                : ''}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleStepSimulation}
              aria-label={isSimulatingSteps ? 'Stop step simulator' : 'Start step simulator'}
              className={`min-h-[44px] px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                isSimulatingSteps
                  ? `${currentAccent.bgClass} text-white`
                  : 'text-[#0A0A0A]/65 dark:text-white/60 hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5'
              }`}
              title="Toggle live walk simulation"
            >
              {isSimulatingSteps ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
              <span>{isSimulatingSteps ? 'Walking' : 'Walk'}</span>
            </button>

            <button
              onClick={() => setShowGoalEditor((prev) => !prev)}
              aria-label="Toggle daily step goal input"
              className="min-h-[48px] min-w-[44px] flex items-center justify-center text-[#0A0A0A] dark:text-[#F2F0EB] hover:opacity-60 transition-opacity cursor-pointer"
              title="Toggle step target editor"
            >
              <ChevronDown
                className={`w-5 h-5 stroke-[1.75] transition-transform duration-200 ${
                  showGoalEditor ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* Centerpiece: Sculptural Interactive Donut + Giant Tabular Step Count */}
        <div className="px-5">
          <CircularStepProgress
            steps={stepsToday}
            goal={stepGoal}
            distanceKm={distanceKm}
            showDistance={settings.showDistance}
            onStepsChange={setSteps}
            onTargetTap={() => {
              setShowGoalEditor(true);
              setTimeout(() => goalInputRef.current?.focus(), 60);
            }}
          />
        </div>

        {/* Manual Daily Step Target Input Row */}
        {showGoalEditor && (
          <div className="px-5 py-3.5 border-t border-[#0A0A0A]/12 dark:border-white/12 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#0A0A0A]/65 dark:text-white/60">
                Daily Step Target
              </span>
              {goalSavedFeedback && (
                <span className="font-semibold text-[#058C52] dark:text-emerald-400">
                  Target updated
                </span>
              )}
            </div>

            <form onSubmit={handleGoalSubmit} className="flex items-center gap-3">
              <input
                ref={goalInputRef}
                type="number"
                min="500"
                step="250"
                aria-label="Daily step goal target"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                placeholder="5000"
                className={`flex-1 min-w-0 bg-transparent border-b border-[#0A0A0A]/25 dark:border-white/25 py-2 text-base font-medium tabular-nums text-[#0A0A0A] dark:text-[#F2F0EB] focus:outline-none ${currentAccent.ringClass} transition-colors`}
              />
              <button
                type="submit"
                className={`min-h-[44px] px-4 rounded-full text-xs font-semibold text-white ${currentAccent.bgClass} ${currentAccent.hoverBgClass} transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0`}
              >
                Set Goal
              </button>
            </form>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-4">
                {GOAL_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleApplyGoal(preset)}
                    className={`min-h-[44px] text-xs font-medium tabular-nums transition-colors cursor-pointer border-b-2 ${
                      stepGoal === preset
                        ? `${currentAccent.textClass} ${currentAccent.borderClass}`
                        : 'border-transparent text-[#0A0A0A]/50 dark:text-white/45 hover:text-[#0A0A0A] dark:hover:text-white'
                    }`}
                  >
                    {preset >= 1000 ? `${preset / 1000}k` : preset}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => addSteps(-250)}
                disabled={stepsToday <= 0}
                className="min-h-[44px] px-2 text-xs font-medium tabular-nums text-[#0A0A0A]/55 dark:text-white/50 hover:text-[#0A0A0A] dark:hover:text-white disabled:opacity-30 cursor-pointer"
              >
                -250 steps
              </button>
            </div>
          </div>
        )}

        {/* Signature 2-Column Hairline Bottom Action Grid */}
        <div className="grid grid-cols-2 border-t border-[#0A0A0A]/15 dark:border-white/15">
          <div className="border-r border-[#0A0A0A]/15 dark:border-white/15 py-5 flex items-center justify-center">
            <button
              type="button"
              onClick={() => addSteps(500)}
              className={`w-24 h-24 rounded-full ${currentAccent.bgClass} ${currentAccent.hoverBgClass} text-white text-sm font-medium tracking-tight tabular-nums flex items-center justify-center transition-transform duration-150 hover:scale-105 active:scale-90 cursor-pointer`}
            >
              +500
            </button>
          </div>
          <div className="py-5 flex items-center justify-center">
            <button
              type="button"
              onClick={() => setShowStepAdjust(true)}
              aria-label="Open step counter options"
              className="min-h-[56px] min-w-[72px] flex items-center justify-center gap-1.5 cursor-pointer group active:scale-90 transition-transform"
            >
              <span className="w-2 h-2 rounded-full bg-[#0A0A0A] dark:bg-[#F2F0EB] group-hover:scale-125 transition-transform" />
              <span className="w-2 h-2 rounded-full bg-[#0A0A0A] dark:bg-[#F2F0EB] group-hover:scale-125 transition-transform" />
              <span className="w-2 h-2 rounded-full bg-[#0A0A0A] dark:bg-[#F2F0EB] group-hover:scale-125 transition-transform" />
            </button>
          </div>
        </div>
      </section>

      {/* PRIMARY MOBILE SCREEN 2: Signal Vermilion — Daily Routines & Orbital Progress */}
      <section className="bg-[#EB462B] dark:bg-[#191210] text-[#0A0A0A] dark:text-[#F2F0EB] flex flex-col justify-between border-b border-[#0A0A0A]/15 dark:border-white/15 transition-colors">
        <div className="px-5 pt-5 pb-2 flex items-start justify-between">
          <div>
            <h2 className="text-3xl font-semibold tracking-[-0.03em] leading-[0.95] text-balance">
              Daily
              <br />
              Routines
            </h2>
            <p className="mt-2 text-xs font-medium text-[#0A0A0A]/65 dark:text-white/55 tabular-nums">
              {completedHabitsCount} of {activeHabits.length} habits · {workouts.length} workouts
            </p>
          </div>
          <button
            onClick={onGoToHabits}
            aria-label="Go to Habits"
            className="min-h-[48px] min-w-[48px] flex items-center justify-center text-[#0A0A0A] dark:text-[#F2F0EB] hover:opacity-60 transition-opacity cursor-pointer"
            title="Manage habits"
          >
            <ChevronDown className="w-5 h-5 stroke-[1.75]" />
          </button>
        </div>

        {/* Centerpiece: Interactive Solid Black Circle with FPS-Animated Vermilion Orbital Circle */}
        <div className="py-5 px-5 flex flex-col items-center justify-center">
          <button
            type="button"
            onClick={handleOrbitalTap}
            aria-label={
              nextIncompleteHabit
                ? `Tap to check off ${nextIncompleteHabit.name}`
                : `${completedHabitsCount} of ${activeHabits.length} habits completed. Open habits.`
            }
            className="relative w-[200px] h-[200px] rounded-full bg-[#0A0A0A] dark:bg-[#F2F0EB] cursor-pointer group transition-transform duration-150 hover:scale-[1.015] active:scale-[0.97] flex items-center justify-center"
          >
            <div
              className="w-14 h-14 rounded-full bg-[#EB462B]"
              style={{
                transform: `translate(${orbitalOffsetX}px, ${orbitalOffsetY}px) scale(${orbitalScale})`
              }}
            />
          </button>
          <p className="mt-3 text-[11px] font-medium text-[#0A0A0A]/65 dark:text-white/55">
            {routineFeedback
              ? routineFeedback
              : nextIncompleteHabit
              ? `Tap circle to complete: ${nextIncompleteHabit.name}`
              : 'All daily habits done · Tap to review'}
          </p>
        </div>

        {/* Bottom Metric Strip */}
        <div className="px-5 pb-4 pt-1 flex items-baseline justify-between gap-4">
          <div className="text-xs font-medium text-[#0A0A0A]/65 dark:text-white/55 tabular-nums">
            <span>Active Time</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{totalWorkoutMinutes} min</span>
          </div>
          <div className="text-5xl font-light tracking-tighter tabular-nums leading-none">
            {completedHabitsCount}
          </div>
        </div>

        {/* Signature 2-Column Hairline Bottom Action Grid */}
        <div className="grid grid-cols-2 border-t border-[#0A0A0A]/15 dark:border-white/15">
          <div className="border-r border-[#0A0A0A]/15 dark:border-white/15 py-5 flex items-center justify-center">
            <button
              type="button"
              onClick={() => setShowAddWorkout(true)}
              className="w-24 h-24 rounded-full bg-[#0A0A0A] text-[#EB462B] dark:bg-[#F2F0EB] dark:text-[#0A0A0A] text-sm font-medium tracking-tight flex items-center justify-center transition-transform duration-150 hover:scale-105 active:scale-90 cursor-pointer"
            >
              Workout
            </button>
          </div>
          <div className="py-5 flex items-center justify-center">
            <button
              type="button"
              onClick={onGoToHabits}
              aria-label="Manage all habits"
              className="min-h-[56px] min-w-[72px] flex items-center justify-center gap-1.5 cursor-pointer group active:scale-90 transition-transform"
            >
              <span className="w-2 h-2 rounded-full bg-[#0A0A0A] dark:bg-[#F2F0EB] group-hover:scale-125 transition-transform" />
              <span className="w-2 h-2 rounded-full bg-[#0A0A0A] dark:bg-[#F2F0EB] group-hover:scale-125 transition-transform" />
              <span className="w-2 h-2 rounded-full bg-[#0A0A0A] dark:bg-[#F2F0EB] group-hover:scale-125 transition-transform" />
            </button>
          </div>
        </div>
      </section>

      {/* Hairline-Divided Single-Column Mobile Ledger: Habits & Workouts */}
      <div className="bg-[#E2E0DA] dark:bg-[#121212]">
        <section className="px-5 py-5 border-b border-[#0A0A0A]/15 dark:border-white/15">
          <div className="flex items-baseline justify-between pb-3 border-b border-[#0A0A0A]/15 dark:border-white/15">
            <h2 className="text-lg font-semibold tracking-tight text-[#0A0A0A] dark:text-[#F2F0EB]">
              Habits Today
            </h2>
            <button
              onClick={onGoToHabits}
              className={`min-h-[44px] px-2 text-xs font-semibold ${currentAccent.textClass} hover:underline cursor-pointer`}
            >
              Manage
            </button>
          </div>

          {activeHabits.length === 0 ? (
            <p className="py-6 text-xs text-[#0A0A0A]/55 dark:text-white/50">
              No active habits. Add one in Habits.
            </p>
          ) : (
            <div>
              {activeHabits.map((habit) => (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  completed={isHabitCompletedToday(habit)}
                  currentStreak={StreakUtils.currentStreak(completions, habit.id)}
                  bestStreak={StreakUtils.bestStreak(completions, habit.id)}
                  onToggle={() => toggleCompletion(habit.id, todayKey)}
                  onDelete={() => deleteHabit(habit.id)}
                />
              ))}
            </div>
          )}
        </section>

        <section className="px-5 py-5">
          <div className="flex items-baseline justify-between pb-3 border-b border-[#0A0A0A]/15 dark:border-white/15">
            <h2 className="text-lg font-semibold tracking-tight text-[#0A0A0A] dark:text-[#F2F0EB]">
              Today&apos;s Workouts
            </h2>
            <button
              onClick={() => setShowAddWorkout(true)}
              className={`min-h-[44px] px-2 text-xs font-semibold ${currentAccent.textClass} hover:underline flex items-center gap-1 cursor-pointer`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>

          {workouts.length === 0 ? (
            <p className="py-6 text-xs text-[#0A0A0A]/55 dark:text-white/50">
              No workouts logged yet.
            </p>
          ) : (
            <div>
              {workouts.map((workout) => (
                <WorkoutRow
                  key={workout.id}
                  workout={workout}
                  onDelete={() => deleteWorkout(workout.id)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <SectionFooter />

      {showAddWorkout && <AddWorkoutDialog onDismiss={() => setShowAddWorkout(false)} />}
      {showStepAdjust && <StepAdjustDialog onDismiss={() => setShowStepAdjust(false)} />}
    </div>
  );
};
