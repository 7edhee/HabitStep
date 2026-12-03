import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useHabit } from '../context/HabitContext';
import { ACCENT_THEMES } from '../utils/themeUtils';
import confetti from 'canvas-confetti';

interface CircularStepProgressProps {
  steps: number;
  goal: number;
  distanceKm?: string;
  showDistance?: boolean;
  onStepsChange?: (newSteps: number) => void;
  onTargetTap?: () => void;
}

type CenterDisplayMode = 'percent' | 'distance' | 'calories';

export const CircularStepProgress: React.FC<CircularStepProgressProps> = ({
  steps,
  goal,
  distanceKm,
  showDistance = false,
  onStepsChange,
  onTargetTap
}) => {
  const { settings, isDarkMode } = useHabit();
  const currentAccent = ACCENT_THEMES[settings.accentColor];

  const targetGoal = Math.max(1, goal);
  const targetRatio = Math.min(1, Math.max(0, steps / targetGoal));

  const [displayedSteps, setDisplayedSteps] = useState(steps);
  const [displayedRatio, setDisplayedRatio] = useState(targetRatio);
  const [centerMode, setCenterMode] = useState<CenterDisplayMode>('percent');
  const [isDragging, setIsDragging] = useState(false);

  const displayedStepsRef = useRef(steps);
  const displayedRatioRef = useRef(targetRatio);
  const isScrubbingRef = useRef(false);
  const lastScrubStepsRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef(0);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const prevStepsRef = useRef(steps);
  const prevGoalRef = useRef(goal);

  const getDurationMs = useCallback(() => {
    if (settings.reduceMotion || settings.animationSpeed === 'instant') return 0;
    if (settings.animationSpeed === 'snappy') return 320;
    return 760;
  }, [settings.reduceMotion, settings.animationSpeed]);

  // Unified FPS-throttled requestAnimationFrame loop for count + arc sweep
  useEffect(() => {
    const startSteps = displayedStepsRef.current;
    const endSteps = steps;
    const startRatio = displayedRatioRef.current;
    const endRatio = targetRatio;

    if (isScrubbingRef.current) {
      displayedStepsRef.current = endSteps;
      displayedRatioRef.current = endRatio;
      setDisplayedSteps(endSteps);
      setDisplayedRatio(endRatio);
      return;
    }

    const duration = getDurationMs();
    if (duration <= 0 || (startSteps === endSteps && Math.abs(startRatio - endRatio) < 0.0005)) {
      displayedStepsRef.current = endSteps;
      displayedRatioRef.current = endRatio;
      setDisplayedSteps(endSteps);
      setDisplayedRatio(endRatio);
      return;
    }

    const minFrameInterval = 1000 / Math.max(15, settings.targetFps || 60);
    const startTime = performance.now();
    lastFrameTimeRef.current = 0;
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);

      // Throttle frame updates according to targetFps (always render final frame)
      if (progress < 1 && lastFrameTimeRef.current > 0 && now - lastFrameTimeRef.current < minFrameInterval * 0.9) {
        frameId = requestAnimationFrame(tick);
        return;
      }
      lastFrameTimeRef.current = now;

      const easeOut = 1 - Math.pow(1 - progress, 3);
      const nextSteps = Math.round(startSteps + (endSteps - startSteps) * easeOut);
      const nextRatio = startRatio + (endRatio - startRatio) * easeOut;

      displayedStepsRef.current = nextSteps;
      displayedRatioRef.current = nextRatio;
      setDisplayedSteps(nextSteps);
      setDisplayedRatio(nextRatio);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        displayedStepsRef.current = endSteps;
        displayedRatioRef.current = endRatio;
        setDisplayedSteps(endSteps);
        setDisplayedRatio(endRatio);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [steps, targetRatio, settings.targetFps, getDurationMs]);

  // Trigger confetti when crossing the goal threshold (not mid-scrub)
  const maybeCelebrate = useCallback(
    (currentSteps: number, currentGoal: number) => {
      const wasReachedBefore = prevStepsRef.current >= prevGoalRef.current;
      const isReachedNow = currentSteps >= currentGoal;

      if (!wasReachedBefore && isReachedNow && currentSteps > 0 && currentGoal > 0 && settings.enableConfetti) {
        try {
          confetti({
            particleCount: 65,
            spread: 65,
            origin: { y: 0.55 }
          });
        } catch (_) {}
      }

      prevStepsRef.current = currentSteps;
      prevGoalRef.current = currentGoal;
    },
    [settings.enableConfetti]
  );

  useEffect(() => {
    if (!isScrubbingRef.current) {
      maybeCelebrate(steps, goal);
    }
  }, [steps, goal, maybeCelebrate]);

  const computeStepsFromPointer = useCallback(
    (clientX: number, clientY: number): { onRing: boolean; nextSteps: number } => {
      const svg = svgRef.current;
      if (!svg) return { onRing: false, nextSteps: steps };
      const rect = svg.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const normalizedRadius = dist / (rect.width / 2);

      // Donut hole is roughly inner 0.45 of half-width
      const onRing = normalizedRadius >= 0.44 && normalizedRadius <= 1.15;

      // Clockwise angle starting from 12 o'clock (-Y axis)
      let angleRad = Math.atan2(dx, -dy);
      if (angleRad < 0) angleRad += 2 * Math.PI;
      const ratio = Math.min(1, Math.max(0, angleRad / (2 * Math.PI)));
      const quantized = Math.round((ratio * targetGoal) / 100) * 100;
      return { onRing, nextSteps: quantized };
    },
    [steps, targetGoal]
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!onStepsChange) return;
    const { onRing, nextSteps } = computeStepsFromPointer(e.clientX, e.clientY);
    if (!onRing) return;

    isScrubbingRef.current = true;
    setIsDragging(true);
    lastScrubStepsRef.current = nextSteps;
    e.currentTarget.setPointerCapture(e.pointerId);
    onStepsChange(nextSteps);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isScrubbingRef.current || !onStepsChange) return;
    const now = performance.now();
    const minFrameInterval = 1000 / Math.max(15, settings.targetFps || 60);
    if (now - lastFrameTimeRef.current < minFrameInterval * 0.85) return;
    lastFrameTimeRef.current = now;

    const { nextSteps } = computeStepsFromPointer(e.clientX, e.clientY);
    if (nextSteps !== lastScrubStepsRef.current) {
      lastScrubStepsRef.current = nextSteps;
      onStepsChange(nextSteps);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isScrubbingRef.current) return;
    isScrubbingRef.current = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch (_) {}
    maybeCelebrate(lastScrubStepsRef.current ?? steps, goal);
    lastScrubStepsRef.current = null;
  };

  const cycleCenterMode = () => {
    setCenterMode((prev) =>
      prev === 'percent' ? 'distance' : prev === 'distance' ? 'calories' : 'percent'
    );
  };

  const rawRatio = steps / targetGoal;
  const progressPercent = Math.min(100, Math.round(rawRatio * 100));
  const animatedPercent = Math.min(100, Math.round(displayedRatio * 100));
  const isGoalReached = steps >= targetGoal;
  const stepsRemaining = Math.max(0, targetGoal - steps);

  const computedDistanceKm =
    distanceKm ?? ((displayedSteps * settings.strideLengthCm) / 100000).toFixed(2);
  const computedCalories = Math.round(displayedSteps * 0.04);

  // Thick sculptural donut geometry matching reference image
  const size = 240;
  const strokeWidth = 52;
  const center = size / 2;
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - displayedRatio * circumference;

  // Overlapping sculptural crimson arc segment
  const leadArcLength =
    displayedRatio > 0.08
      ? Math.min(circumference * 0.24, displayedRatio * circumference * 0.45)
      : 0;
  const leadRotationDeg = -90 + displayedRatio * 360 - (leadArcLength / circumference) * 360;

  return (
    <div className="flex flex-col justify-between w-full">
      {/* Sculptural Thick Interactive Donut Ring */}
      <div className="flex flex-col items-center justify-center py-4">
        <div className="relative w-[228px] h-[228px] sm:w-[244px] sm:h-[244px] flex items-center justify-center select-none">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${size} ${size}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className={`w-full h-full overflow-visible touch-none ${
              onStepsChange ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
            }`}
            aria-label={`Interactive step progress ring: ${progressPercent}% of ${targetGoal} goal. Drag ring to adjust steps.`}
          >
            <defs>
              <filter id="donutDepth" x="-15%" y="-15%" width="130%" height="130%">
                <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#000000" floodOpacity="0.18" />
              </filter>
            </defs>

            {/* Background Ring Track */}
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke={isDarkMode ? 'rgba(255,255,255,0.07)' : 'rgba(10,10,10,0.07)'}
              strokeWidth={strokeWidth}
            />

            {/* Main Animated Progress Arc */}
            <g transform={`rotate(-90 ${center} ${center})`}>
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="transparent"
                stroke={isGoalReached ? '#10B981' : currentAccent.primaryHex}
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </g>

            {/* Sculptural Overlapping Depth Arc */}
            {leadArcLength > 0 && (
              <g transform={`rotate(${leadRotationDeg} ${center} ${center})`}>
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="transparent"
                  stroke={isGoalReached ? '#047857' : currentAccent.deepHex}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${leadArcLength} ${circumference}`}
                  strokeLinecap="round"
                  opacity={0.78}
                  filter="url(#donutDepth)"
                />
              </g>
            )}
          </svg>

          {/* Interactive Center Hole Button — Tap to cycle %, km, kcal */}
          <button
            type="button"
            onClick={cycleCenterMode}
            aria-label="Cycle center metric between percentage, distance, and calories"
            className="absolute w-[108px] h-[108px] rounded-full flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-95 focus:outline-none"
          >
            {centerMode === 'percent' && (
              <>
                <span className="text-xl font-medium tracking-tight tabular-nums text-[#0A0A0A] dark:text-[#F2F0EB]">
                  {animatedPercent}%
                </span>
                <span className="text-[11px] font-medium text-[#0A0A0A]/50 dark:text-white/45 mt-0.5 tabular-nums">
                  {isGoalReached ? 'Reached' : `${stepsRemaining.toLocaleString()} left`}
                </span>
              </>
            )}
            {centerMode === 'distance' && (
              <>
                <span className="text-xl font-medium tracking-tight tabular-nums text-[#0A0A0A] dark:text-[#F2F0EB]">
                  {computedDistanceKm}
                </span>
                <span className="text-[11px] font-medium text-[#0A0A0A]/50 dark:text-white/45 mt-0.5">
                  km walked
                </span>
              </>
            )}
            {centerMode === 'calories' && (
              <>
                <span className="text-xl font-medium tracking-tight tabular-nums text-[#0A0A0A] dark:text-[#F2F0EB]">
                  {computedCalories}
                </span>
                <span className="text-[11px] font-medium text-[#0A0A0A]/50 dark:text-white/45 mt-0.5">
                  kcal est.
                </span>
              </>
            )}
          </button>
        </div>

        <p className="mt-1 text-[11px] font-medium text-[#0A0A0A]/45 dark:text-white/40">
          {isDragging ? 'Release to set steps' : 'Drag ring to scrub · Tap center to cycle'}
        </p>
      </div>

      {/* Signature Reference Metric Strip: small muted label + large light tabular numbers */}
      <div className="pt-2 pb-2 flex items-baseline justify-between gap-4 flex-wrap">
        <button
          type="button"
          onClick={onTargetTap}
          disabled={!onTargetTap}
          className={`flex items-baseline gap-2.5 text-left ${
            onTargetTap ? 'cursor-pointer hover:opacity-75 transition-opacity' : ''
          }`}
        >
          <span className="text-xs font-medium text-[#0A0A0A]/50 dark:text-white/45">
            Target
          </span>
          <span className="text-3xl sm:text-4xl font-light tracking-tighter tabular-nums text-[#0A0A0A] dark:text-[#F2F0EB] leading-none">
            {targetGoal.toLocaleString()}
          </span>
        </button>

        <div className="flex items-baseline gap-2.5 ml-auto">
          <span className="text-xs font-medium text-[#0A0A0A]/50 dark:text-white/45">
            Steps
          </span>
          <span className="text-5xl sm:text-6xl font-light tracking-tighter tabular-nums text-[#0A0A0A] dark:text-[#F2F0EB] leading-none">
            {displayedSteps.toLocaleString()}
          </span>
        </div>
      </div>

      {showDistance && distanceKm && (
        <div className="pb-2 text-xs text-[#0A0A0A]/55 dark:text-white/50 flex items-center gap-2 tabular-nums">
          <span>{distanceKm} km walked</span>
          <span aria-hidden="true">·</span>
          <span>~{Math.round(steps * 0.04)} kcal</span>
          <span aria-hidden="true">·</span>
          <span>{isGoalReached ? 'Daily goal met' : `${stepsRemaining.toLocaleString()} remaining`}</span>
        </div>
      )}
    </div>
  );
};
