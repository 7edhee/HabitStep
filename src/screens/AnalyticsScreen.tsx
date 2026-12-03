import React, { useMemo, useState } from 'react';
import { useHabit } from '../context/HabitContext';
import { computeAnalyticsSnapshot } from '../utils/analyticsUtils';
import { SectionFooter } from '../components/SectionFooter';
import { Flame, Play } from 'lucide-react';

type SpineId = 'weekly' | 'monthly' | 'yearly' | 'habits' | 'workouts';
type PeriodFilter = 'all' | 'weekly' | 'monthly' | 'yearly';

export const AnalyticsScreen: React.FC = () => {
  const { dailyStepsHistory, habits, completions, workouts, stepGoal, settings } = useHabit();

  const snapshot = useMemo(
    () =>
      computeAnalyticsSnapshot({
        dailyStepsHistory,
        habits,
        completions,
        workouts,
        stepGoal,
        strideLengthCm: settings.strideLengthCm
      }),
    [dailyStepsHistory, habits, completions, workouts, stepGoal, settings.strideLengthCm]
  );

  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');
  const [expandedId, setExpandedId] = useState<SpineId | null>('weekly');
  const [selectedWeekDayIdx, setSelectedWeekDayIdx] = useState<number>(6);
  const [selectedMonthDayIdx, setSelectedMonthDayIdx] = useState<number>(29);
  const [selectedYearMonthIdx, setSelectedYearMonthIdx] = useState<number>(new Date().getMonth());
  const [tiltBoost, setTiltBoost] = useState<boolean>(false);

  const handleToggleSpine = (id: SpineId) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleFilterSelect = (filter: PeriodFilter) => {
    setPeriodFilter(filter);
    if (filter !== 'all') {
      setExpandedId(filter);
    }
  };

  const cycleScope = () => {
    const order: PeriodFilter[] = ['all', 'weekly', 'monthly', 'yearly'];
    const next = order[(order.indexOf(periodFilter) + 1) % order.length];
    handleFilterSelect(next);
  };

  const visibleSpines: SpineId[] =
    periodFilter === 'all'
      ? ['weekly', 'monthly', 'yearly', 'habits', 'workouts']
      : [periodFilter];

  const transitionClass = settings.reduceMotion ? '' : 'transition-all duration-300 ease-out';

  // Selected sub-inspection values
  const inspectedWeekDay = snapshot.weekly.days[selectedWeekDayIdx] ?? snapshot.weekly.days[6];
  const inspectedMonthDay = snapshot.monthly.days[selectedMonthDayIdx] ?? snapshot.monthly.days[29];
  const inspectedYearMonth =
    snapshot.yearly.months[selectedYearMonthIdx] ?? snapshot.yearly.months[new Date().getMonth()];

  const maxWeeklySteps = Math.max(...snapshot.weekly.days.map((d) => d.steps), stepGoal, 1000);
  const maxYearlyMonthSteps = Math.max(...snapshot.yearly.months.map((m) => m.steps), stepGoal, 1000);

  return (
    <div className="pb-28 min-h-full bg-[#060606] text-[#F5F4F0] relative overflow-x-hidden">
      {/* Subtle Top Concentric Studio Watermark Graphics (echoing reference top emblem) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-56 overflow-hidden opacity-25"
      >
        <svg viewBox="0 0 400 200" className="w-full h-full">
          <circle cx="200" cy="86" r="24" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
          <circle cx="200" cy="86" r="42" fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth="1.2" />
          <circle cx="200" cy="86" r="60" fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="1.2" />
          <circle cx="200" cy="86" r="78" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1.2" />
        </svg>
      </div>

      {/* Reference-Matched Studio Header */}
      <header className="relative z-10 px-5 pt-5 pb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Geometric Outline Editorial Wordmark */}
          <svg
            viewBox="0 0 112 34"
            className="w-24 h-8 shrink-0"
            aria-label="HabitStep Analytics"
          >
            <text
              x="2"
              y="26"
              fill="none"
              stroke="rgba(255,255,255,0.72)"
              strokeWidth="1.25"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="800"
              fontSize="24"
              letterSpacing="-1"
            >
              H.INS
            </text>
          </svg>

          <div className="h-7 w-px bg-white/20 shrink-0" />

          <div className="min-w-0">
            <p className="text-[11px] font-medium text-white/75 leading-tight truncate">
              HabitStep Studio
            </p>
            <p className="text-[11px] text-white/45 leading-tight truncate">
              Weekly · Monthly · Yearly
            </p>
          </div>
        </div>

        {/* Two Circular Top-Right Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={cycleScope}
            aria-label="Cycle analytics period filter"
            title="Cycle Weekly / Monthly / Yearly"
            className="w-11 h-11 rounded-full border border-white/25 bg-[#191611] flex items-center justify-center cursor-pointer hover:border-white/50 active:scale-95 transition-transform"
          >
            <div className="w-8 h-8 rounded-full bg-[#E5BA64] text-[#0A0A0A] flex items-center justify-center font-bold text-[10px] tabular-nums">
              {snapshot.habitStats.bestStreak}d
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTiltBoost((prev) => !prev)}
            aria-label="Toggle 3D perspective angle"
            title="Toggle 3D shelf tilt"
            className={`w-11 h-11 rounded-full border flex items-center justify-center cursor-pointer active:scale-95 transition-colors ${
              tiltBoost
                ? 'border-[#FA2A0A] text-[#FA2A0A] bg-[#FA2A0A]/10'
                : 'border-white/25 text-white/75 hover:border-white/50'
            }`}
          >
            <span className="text-xs font-mono tracking-tighter font-medium">/||</span>
          </button>
        </div>
      </header>

      {/* Interactive Scope Segmented Filter */}
      <div className="relative z-10 px-5 pb-3 border-b border-white/10">
        <div className="grid grid-cols-4 gap-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'weekly', label: 'Weekly' },
              { id: 'monthly', label: 'Monthly' },
              { id: 'yearly', label: 'Yearly' }
            ] as { id: PeriodFilter; label: string }[]
          ).map((item) => {
            const active = periodFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleFilterSelect(item.id)}
                className={`min-h-[44px] text-xs font-semibold tracking-tight border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#FA2A0A] text-white'
                    : 'border-transparent text-white/45 hover:text-white/80'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3D Perspective Spine Stack List */}
      <div className="relative z-10 px-4 pt-3 divide-y divide-white/[0.06]">
        {/* 1. WEEKLY INSIGHTS SPINE (Chalk White + Bold Charcoal Condensed Face) */}
        {visibleSpines.includes('weekly') && (
          <div className="py-4">
            <button
              type="button"
              onClick={() => handleToggleSpine('weekly')}
              aria-expanded={expandedId === 'weekly'}
              className="w-full flex items-center gap-4 text-left cursor-pointer group focus:outline-none"
            >
              {/* Left 3D Spine + Angled Face (matching top "13 Minutes to the Moon" slab) */}
              <div className="w-[62%] shrink-0" style={{ perspective: '680px' }}>
                <div
                  className={`relative ${transitionClass} group-hover:translate-x-0.5`}
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: tiltBoost ? 'rotateX(-12deg)' : 'rotateX(0deg)'
                  }}
                >
                  {/* Crisp Top Spine Edge */}
                  <div className="h-[22px] bg-gradient-to-b from-[#F4F2EC] via-[#EAE7E0] to-[#CAC6BE] border border-white/40 flex items-center justify-between px-2 shadow-[0_-4px_14px_rgba(255,255,255,0.06)]">
                    <div className="flex-1 h-2.5 flex flex-col justify-between pr-2 opacity-35">
                      <span className="h-px bg-[#0A0A0A]" />
                      <span className="h-px bg-[#0A0A0A]" />
                      <span className="h-px bg-[#0A0A0A]" />
                    </div>
                    <div className="w-6 h-4 bg-[#141416] text-white text-[8px] font-bold flex items-center justify-center tracking-tighter shrink-0">
                      7D
                    </div>
                  </div>

                  {/* Angled Underside Cover Face */}
                  <div
                    className="mx-[3px] h-[46px] bg-gradient-to-b from-[#1E1F26] via-[#121318] to-[#08080A] border-x border-b border-white/15 px-3 flex items-center justify-between overflow-hidden origin-top"
                    style={{
                      transform: `rotateX(${tiltBoost ? '-42deg' : '-32deg'})`,
                      boxShadow: '0 14px 24px rgba(0,0,0,0.85)'
                    }}
                  >
                    <div className="leading-[0.86] font-extrabold tracking-tighter text-[#EAE7E0] text-sm uppercase">
                      7 DAYS
                      <br />
                      WEEKLY
                    </div>
                    <div className="text-right tabular-nums">
                      <span className="block text-[10px] font-semibold text-white/75">
                        {snapshot.weekly.goalDays}/7
                      </span>
                      <span className="block text-[9px] text-white/45">goals</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Metadata Column */}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">Weekly Insights</p>
                <p className="text-[11px] text-white/50 mt-0.5 tabular-nums truncate">
                  {snapshot.weekly.totalSteps.toLocaleString()} steps · {snapshot.weekly.distanceKm} km
                </p>
                <div className="mt-2 flex items-center gap-1.5 text-white/75">
                  <Play
                    className={`w-2.5 h-2.5 fill-current ${transitionClass} ${
                      expandedId === 'weekly' ? 'rotate-90 text-[#FA2A0A]' : ''
                    }`}
                  />
                  <span className="text-[10px] text-white/45 tabular-nums">
                    {snapshot.weekly.deltaPercent !== null
                      ? `${snapshot.weekly.deltaPercent >= 0 ? '+' : ''}${snapshot.weekly.deltaPercent}% vs prior wk`
                      : `${snapshot.weekly.activeDays} active days`}
                  </span>
                </div>
              </div>
            </button>

            {/* Expanded Weekly Breakdown */}
            {expandedId === 'weekly' && (
              <div className="mt-4 pt-4 border-t border-white/10 space-y-4">
                <div className="grid grid-cols-4 gap-2 text-left tabular-nums">
                  <div>
                    <span className="text-[10px] text-white/45 block">Total</span>
                    <span className="text-sm font-semibold text-white">
                      {snapshot.weekly.totalSteps.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-white/45 block">Daily Avg</span>
                    <span className="text-sm font-semibold text-white">
                      {snapshot.weekly.avgSteps.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-white/45 block">Check-ins</span>
                    <span className="text-sm font-semibold text-white">
                      {snapshot.weekly.totalCheckIns}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-white/45 block">Workouts</span>
                    <span className="text-sm font-semibold text-white">
                      {snapshot.weekly.totalWorkoutMins}m
                    </span>
                  </div>
                </div>

                {/* 7-Day Interactive Bars */}
                <div className="flex items-end justify-between gap-2 h-24 pt-2">
                  {snapshot.weekly.days.map((day, idx) => {
                    const h = Math.max(10, Math.round((day.steps / maxWeeklySteps) * 100));
                    const isSel = selectedWeekDayIdx === idx;
                    return (
                      <button
                        key={day.key}
                        type="button"
                        onClick={() => setSelectedWeekDayIdx(idx)}
                        className="flex-1 min-h-[44px] h-full flex flex-col items-center justify-end gap-1.5 cursor-pointer group focus:outline-none"
                      >
                        <div className="w-full h-14 bg-white/[0.06] flex items-end">
                          <div
                            className={`w-full ${transitionClass} ${
                              isSel
                                ? 'bg-[#FA2A0A]'
                                : day.goalMet
                                ? 'bg-[#EAE7E0]'
                                : 'bg-white/30 group-hover:bg-white/50'
                            }`}
                            style={{ height: `${h}%` }}
                          />
                        </div>
                        <span
                          className={`text-[10px] font-medium ${
                            isSel ? 'text-white font-semibold' : 'text-white/45'
                          }`}
                        >
                          {day.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {inspectedWeekDay && (
                  <div className="flex items-center justify-between text-[11px] text-white/60 tabular-nums pt-1 border-t border-white/[0.06]">
                    <span className="font-medium text-white/85">{inspectedWeekDay.fullLabel}</span>
                    <span>
                      {inspectedWeekDay.steps.toLocaleString()} steps · {inspectedWeekDay.checkIns} habits ·{' '}
                      {inspectedWeekDay.workoutMins}m
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 2. MONTHLY INSIGHTS SPINE (Vibrant Signal Red — matching "RadioLab" slab) */}
        {visibleSpines.includes('monthly') && (
          <div className="py-5">
            <button
              type="button"
              onClick={() => handleToggleSpine('monthly')}
              aria-expanded={expandedId === 'monthly'}
              className="w-full flex items-center gap-4 text-left cursor-pointer group focus:outline-none"
            >
              {/* Left Straight-On Vibrant Red Spine */}
              <div className="w-[62%] shrink-0" style={{ perspective: '680px' }}>
                <div
                  className={`relative ${transitionClass} group-hover:translate-x-0.5`}
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: tiltBoost ? 'rotateX(-8deg)' : 'rotateX(0deg)'
                  }}
                >
                  {/* Top Paper Lip */}
                  <div className="mx-[2px] h-[5px] bg-gradient-to-b from-[#FF8C75] to-[#FA2A0A]" />
                  {/* Main Red Ribbed Spine */}
                  <div className="h-[26px] bg-gradient-to-r from-[#FA2A0A] via-[#FF3414] to-[#D92106] border-y border-[#FF7058]/40 px-2 flex items-center justify-between shadow-[0_10px_22px_rgba(250,42,10,0.22)]">
                    <div className="flex-1 h-3.5 flex flex-col justify-between pr-2">
                      <span className="h-px bg-[#FFF0EC]/55" />
                      <span className="h-px bg-[#FFF0EC]/35" />
                      <span className="h-px bg-[#FFF0EC]/55" />
                      <span className="h-px bg-[#FFF0EC]/35" />
                    </div>
                    <div className="w-7 h-5 bg-[#8E1200]/75 border border-white/25 text-white text-[8px] font-bold flex items-center justify-center tracking-tight shrink-0">
                      30D
                    </div>
                  </div>
                  {/* Under Shadow Bevel */}
                  <div className="mx-[4px] h-[7px] bg-gradient-to-b from-[#7E1203] to-transparent opacity-80" />
                </div>
              </div>

              {/* Right Metadata Column */}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">Monthly Insights</p>
                <p className="text-[11px] text-white/50 mt-0.5 tabular-nums truncate">
                  {snapshot.monthly.totalSteps.toLocaleString()} steps · {snapshot.monthly.goalDays}d met
                </p>
                <div className="mt-2 flex items-center gap-1.5 text-white/75">
                  <Play
                    className={`w-2.5 h-2.5 fill-current ${transitionClass} ${
                      expandedId === 'monthly' ? 'rotate-90 text-[#FA2A0A]' : ''
                    }`}
                  />
                  <span className="text-[10px] text-white/45 tabular-nums">
                    {snapshot.monthly.deltaPercent !== null
                      ? `${snapshot.monthly.deltaPercent >= 0 ? '+' : ''}${snapshot.monthly.deltaPercent}% vs prior 30d`
                      : `${snapshot.monthly.activeDays}/30 active days`}
                  </span>
                </div>
              </div>
            </button>

            {/* Expanded Monthly Breakdown + 30-Day Consistency Grid */}
            {expandedId === 'monthly' && (
              <div className="mt-4 pt-4 border-t border-white/10 space-y-4">
                <div className="grid grid-cols-4 gap-2 text-left tabular-nums">
                  <div>
                    <span className="text-[10px] text-white/45 block">30d Steps</span>
                    <span className="text-sm font-semibold text-white">
                      {snapshot.monthly.totalSteps.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-white/45 block">Daily Avg</span>
                    <span className="text-sm font-semibold text-white">
                      {snapshot.monthly.avgSteps.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-white/45 block">Distance</span>
                    <span className="text-sm font-semibold text-white">
                      {snapshot.monthly.distanceKm} km
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-white/45 block">Best Day</span>
                    <span className="text-sm font-semibold text-white">
                      {snapshot.monthly.bestDay.steps.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* 30-Day Interactive Step Heatmap (10 columns x 3 rows) */}
                <div>
                  <div className="flex items-center justify-between text-[10px] text-white/45 mb-2">
                    <span>30-Day Rhythm (tap cell to inspect)</span>
                    <span>{snapshot.monthly.goalDays} goal hits</span>
                  </div>
                  <div className="grid grid-cols-10 gap-1.5">
                    {snapshot.monthly.days.map((day, idx) => {
                      const ratio = Math.min(1, day.steps / Math.max(1, stepGoal));
                      const isSel = selectedMonthDayIdx === idx;
                      const bgClass = day.goalMet
                        ? 'bg-[#FA2A0A]'
                        : ratio >= 0.5
                        ? 'bg-[#FA2A0A]/55'
                        : day.steps > 0
                        ? 'bg-white/25'
                        : 'bg-white/[0.07]';
                      return (
                        <button
                          key={day.key}
                          type="button"
                          onClick={() => setSelectedMonthDayIdx(idx)}
                          aria-label={`${day.fullLabel}: ${day.steps.toLocaleString()} steps`}
                          className={`h-7 flex items-center justify-center text-[9px] tabular-nums cursor-pointer ${bgClass} ${
                            isSel ? 'ring-1 ring-white text-white font-bold' : 'text-white/75'
                          }`}
                        >
                          {day.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {inspectedMonthDay && (
                  <div className="flex items-center justify-between text-[11px] text-white/60 tabular-nums pt-1 border-t border-white/[0.06]">
                    <span className="font-medium text-white/85">{inspectedMonthDay.fullLabel}</span>
                    <span>
                      {inspectedMonthDay.steps.toLocaleString()} steps ·{' '}
                      {Math.round((inspectedMonthDay.steps / Math.max(1, stepGoal)) * 100)}% of target
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 3. YEARLY INSIGHTS SPINE (Deep Violet — matching "Twenty Thousand Hertz" slab) */}
        {visibleSpines.includes('yearly') && (
          <div className="py-5">
            <button
              type="button"
              onClick={() => handleToggleSpine('yearly')}
              aria-expanded={expandedId === 'yearly'}
              className="w-full flex items-center gap-4 text-left cursor-pointer group focus:outline-none"
            >
              {/* Left Clean Purple Spine */}
              <div className="w-[62%] shrink-0" style={{ perspective: '680px' }}>
                <div
                  className={`relative ${transitionClass} group-hover:translate-x-0.5`}
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: tiltBoost ? 'rotateX(6deg)' : 'rotateX(0deg)'
                  }}
                >
                  <div className="mx-[2px] h-[3px] bg-[#9D70D8]/60" />
                  <div className="h-[24px] bg-gradient-to-r from-[#5D3394] via-[#6D3CA9] to-[#4E287D] border-y border-[#9D70D8]/35 px-2 flex items-center justify-between shadow-[0_10px_20px_rgba(109,60,169,0.2)]">
                    <div className="flex-1 h-3 flex flex-col justify-between pr-2 opacity-30">
                      <span className="h-px bg-white" />
                      <span className="h-px bg-white" />
                    </div>
                    <div className="w-8 h-4 bg-[#311754] border border-white/20 text-white text-[8px] font-bold flex items-center justify-center tabular-nums shrink-0">
                      {snapshot.yearly.year}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Metadata Column */}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">Yearly Insights</p>
                <p className="text-[11px] text-white/50 mt-0.5 tabular-nums truncate">
                  {snapshot.yearly.totalSteps.toLocaleString()} steps · {snapshot.yearly.distanceKm} km
                </p>
                <div className="mt-2 flex items-center gap-1.5 text-white/75">
                  <Play
                    className={`w-2.5 h-2.5 fill-current ${transitionClass} ${
                      expandedId === 'yearly' ? 'rotate-90 text-[#9D70D8]' : ''
                    }`}
                  />
                  <span className="text-[10px] text-white/45 tabular-nums">
                    Peak {snapshot.yearly.peakMonth.label} · {snapshot.yearly.activeDays}d logged
                  </span>
                </div>
              </div>
            </button>

            {/* Expanded Yearly 12-Month Breakdown */}
            {expandedId === 'yearly' && (
              <div className="mt-4 pt-4 border-t border-white/10 space-y-4">
                <div className="grid grid-cols-4 gap-2 text-left tabular-nums">
                  <div>
                    <span className="text-[10px] text-white/45 block">{snapshot.yearly.year} Total</span>
                    <span className="text-sm font-semibold text-white">
                      {snapshot.yearly.totalSteps.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-white/45 block">Mo Avg</span>
                    <span className="text-sm font-semibold text-white">
                      {snapshot.yearly.avgMonthlySteps.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-white/45 block">Calories</span>
                    <span className="text-sm font-semibold text-white">
                      {snapshot.yearly.calories.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-white/45 block">Peak Mo</span>
                    <span className="text-sm font-semibold text-white">
                      {snapshot.yearly.peakMonth.label}
                    </span>
                  </div>
                </div>

                {/* 12-Month Interactive Bar Chart */}
                <div className="flex items-end justify-between gap-1 h-24 pt-2">
                  {snapshot.yearly.months.map((m) => {
                    const h = m.steps > 0 ? Math.max(12, Math.round((m.steps / maxYearlyMonthSteps) * 100)) : 6;
                    const isSel = selectedYearMonthIdx === m.monthIndex;
                    return (
                      <button
                        key={m.monthLabel}
                        type="button"
                        onClick={() => setSelectedYearMonthIdx(m.monthIndex)}
                        className="flex-1 min-h-[44px] h-full flex flex-col items-center justify-end gap-1.5 cursor-pointer group focus:outline-none"
                      >
                        <div className="w-full h-14 bg-white/[0.05] flex items-end">
                          <div
                            className={`w-full ${transitionClass} ${
                              isSel
                                ? 'bg-[#9D70D8]'
                                : m.steps > 0
                                ? 'bg-[#6D3CA9] group-hover:bg-[#8B5CF6]'
                                : 'bg-white/10'
                            }`}
                            style={{ height: `${h}%` }}
                          />
                        </div>
                        <span
                          className={`text-[9px] font-medium ${
                            isSel ? 'text-white font-bold' : 'text-white/40'
                          }`}
                        >
                          {m.monthLabel.slice(0, 1)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {inspectedYearMonth && (
                  <div className="flex items-center justify-between text-[11px] text-white/60 tabular-nums pt-1 border-t border-white/[0.06]">
                    <span className="font-medium text-white/85">
                      {inspectedYearMonth.monthLabel} {snapshot.yearly.year}
                    </span>
                    <span>
                      {inspectedYearMonth.steps.toLocaleString()} steps · {inspectedYearMonth.checkIns} check-ins ·{' '}
                      {inspectedYearMonth.workoutMins}m
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 4. HABIT STREAKS SPINE (Warm Golden Ochre — matching "The Last Archive" tilted slab) */}
        {visibleSpines.includes('habits') && (
          <div className="py-4">
            <button
              type="button"
              onClick={() => handleToggleSpine('habits')}
              aria-expanded={expandedId === 'habits'}
              className="w-full flex items-center gap-4 text-left cursor-pointer group focus:outline-none"
            >
              {/* Left Upward-Tilted Amber Cover + Cream Spine */}
              <div className="w-[62%] shrink-0" style={{ perspective: '680px' }}>
                <div
                  className={`relative ${transitionClass} group-hover:translate-x-0.5`}
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Angled Top Amber Cover Surface */}
                  <div
                    className="mx-[4px] h-[28px] bg-gradient-to-b from-[#B87424] via-[#DE9A43] to-[#EAA953] border-x border-t border-[#FFD494]/45 px-3 flex items-end justify-between pb-1 overflow-hidden origin-bottom"
                    style={{
                      transform: `rotateX(${tiltBoost ? '48deg' : '38deg'})`
                    }}
                  >
                    <span className="text-[9px] font-bold tracking-widest text-[#231404]/75 uppercase">
                      HABIT CONSISTENCY
                    </span>
                    <Flame className="w-3.5 h-3.5 text-[#231404]/70" />
                  </div>

                  {/* Crisp Cream + Amber Front Spine */}
                  <div className="h-[22px] bg-[#F2DEC0] border-2 border-[#E39F46] px-2 flex items-center justify-between shadow-[0_10px_20px_rgba(227,159,70,0.16)]">
                    <div className="flex-1 h-2.5 flex flex-col justify-between pr-2 opacity-30">
                      <span className="h-px bg-[#7A4A10]" />
                      <span className="h-px bg-[#7A4A10]" />
                    </div>
                    <div className="w-7 h-3.5 bg-[#E39F46] text-[#1A0E03] text-[8px] font-bold flex items-center justify-center tabular-nums shrink-0">
                      {snapshot.habitStats.overallRate30}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Metadata Column */}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">Habit Consistency</p>
                <p className="text-[11px] text-white/50 mt-0.5 tabular-nums truncate">
                  {snapshot.habitStats.bestStreak}d best · {snapshot.habitStats.overallRate30}% 30d rate
                </p>
                <div className="mt-2 flex items-center gap-1.5 text-white/75">
                  <Play
                    className={`w-2.5 h-2.5 fill-current ${transitionClass} ${
                      expandedId === 'habits' ? 'rotate-90 text-[#E59E42]' : ''
                    }`}
                  />
                  <span className="text-[10px] text-white/45 tabular-nums">
                    {snapshot.habitStats.rows.length} active routines
                  </span>
                </div>
              </div>
            </button>

            {expandedId === 'habits' && (
              <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
                {snapshot.habitStats.rows.length === 0 ? (
                  <p className="text-xs text-white/50">No active habits configured yet.</p>
                ) : (
                  <div className="space-y-3">
                    {snapshot.habitStats.rows.map((row) => (
                      <div key={row.id} className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                          <span className="font-medium text-white truncate">{row.name}</span>
                          <span className="text-white/55 shrink-0">
                            {row.rate30}% · {row.bestStreak}d best
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-white/10">
                          <div
                            className={`h-full bg-[#E59E42] ${transitionClass}`}
                            style={{ width: `${Math.max(4, row.rate30)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 5. WORKOUT VOLUME SPINE (Putty Stone + Crimson Line Art — matching bottom "Heavy Thursdays" slab) */}
        {visibleSpines.includes('workouts') && (
          <div className="py-4">
            <button
              type="button"
              onClick={() => handleToggleSpine('workouts')}
              aria-expanded={expandedId === 'workouts'}
              className="w-full flex items-center gap-4 text-left cursor-pointer group focus:outline-none"
            >
              {/* Left Deep Upward-Tilted Stone Slab */}
              <div className="w-[62%] shrink-0" style={{ perspective: '680px' }}>
                <div
                  className={`relative ${transitionClass} group-hover:translate-x-0.5`}
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Angled Top Stone Cover with Crisp Crimson Pulse/Botanical Line Graphic */}
                  <div
                    className="mx-[5px] h-[36px] bg-gradient-to-b from-[#989590] via-[#C6C2BC] to-[#DCD8D1] border-x border-t border-white/40 flex items-center justify-center overflow-hidden origin-bottom"
                    style={{
                      transform: `rotateX(${tiltBoost ? '54deg' : '45deg'})`
                    }}
                  >
                    <svg viewBox="0 0 180 36" className="w-36 h-8 opacity-85" aria-hidden="true">
                      <path
                        d="M10 20 H52 L62 8 L72 28 L84 12 L94 24 L106 18 H170"
                        fill="none"
                        stroke="#B42336"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>

                  {/* Crisp Warm Stone Spine */}
                  <div className="h-[20px] bg-gradient-to-r from-[#DDD9D2] via-[#ECE8E2] to-[#CEC9C2] border-y border-white/45 px-2 flex items-center justify-between shadow-[0_12px_22px_rgba(0,0,0,0.6)]">
                    <div className="flex-1 h-2 flex flex-col justify-between pr-2 opacity-25">
                      <span className="h-px bg-[#0A0A0A]" />
                      <span className="h-px bg-[#0A0A0A]" />
                    </div>
                    <div className="w-7 h-3.5 bg-[#B42336] text-white text-[8px] font-bold flex items-center justify-center tabular-nums shrink-0">
                      {snapshot.workoutStats.totalMinutes}m
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Metadata Column */}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">Workout Output</p>
                <p className="text-[11px] text-white/50 mt-0.5 tabular-nums truncate">
                  {snapshot.workoutStats.totalMinutes} min · {snapshot.workoutStats.totalCalories.toLocaleString()} kcal
                </p>
                <div className="mt-2 flex items-center gap-1.5 text-white/75">
                  <Play
                    className={`w-2.5 h-2.5 fill-current ${transitionClass} ${
                      expandedId === 'workouts' ? 'rotate-90 text-[#E65D6F]' : ''
                    }`}
                  />
                  <span className="text-[10px] text-white/45 tabular-nums">
                    {snapshot.workoutStats.totalSessions} sessions logged
                  </span>
                </div>
              </div>
            </button>

            {expandedId === 'workouts' && (
              <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
                {snapshot.workoutStats.byType.length === 0 ? (
                  <p className="text-xs text-white/50">No workouts logged yet.</p>
                ) : (
                  <div className="divide-y divide-white/[0.08]">
                    {snapshot.workoutStats.byType.map((item) => (
                      <div
                        key={item.type}
                        className="py-2.5 flex items-center justify-between text-xs tabular-nums"
                      >
                        <div>
                          <span className="font-semibold text-white">{item.type}</span>
                          <span className="ml-2 text-white/45">
                            {item.count} {item.count === 1 ? 'session' : 'sessions'}
                          </span>
                        </div>
                        <span className="text-white/80 font-medium">
                          {item.totalMinutes} min · {item.totalCalories.toLocaleString()} kcal
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-4">
        <SectionFooter variant="studio" />
      </div>
    </div>
  );
};
