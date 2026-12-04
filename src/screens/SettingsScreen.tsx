import React, { useState, useRef, useEffect } from 'react';
import { useHabit } from '../context/HabitContext';
import { ThemeMode, AccentColor, TargetFps, AnimationSpeed } from '../types';
import { ACCENT_THEMES } from '../utils/themeUtils';
import { SectionFooter } from '../components/SectionFooter';
import {
  Sun,
  Moon,
  Laptop,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  Check,
  Pause,
  Play,
  Activity,
  Footprints,
  Navigation,
  MapPin,
  ShieldCheck,
  ChevronRight,
  Star,
  Code2,
  Bug,
  Lightbulb,
  MessageSquarePlus,
  Copy,
  ExternalLink
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Capacitor } from '@capacitor/core';
import { PrivacyPolicyScreen } from './PrivacyPolicyScreen';

type IssueCategory = 'bug' | 'feature' | 'other';

const ISSUE_CATEGORIES: {
  id: IssueCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'bug', label: 'Bug', icon: Bug },
  { id: 'feature', label: 'Feature', icon: Lightbulb },
  { id: 'other', label: 'Other', icon: MessageSquarePlus }
];

const REPO_URL = 'https://github.com/7edhee/HabitStep';
const ISSUES_URL = `${REPO_URL}/issues`;

const FPS_OPTIONS: TargetFps[] = [30, 60, 90, 120];
const SPEED_OPTIONS: { id: AnimationSpeed; label: string }[] = [
  { id: 'instant', label: 'Instant' },
  { id: 'snappy', label: 'Snappy' },
  { id: 'smooth', label: 'Smooth' }
];

export const SettingsScreen: React.FC = () => {
  const {
    settings,
    updateSettings,
    stepGoal,
    setStepGoal,
    stepDiagnostics,
    locationDiagnostics,
    startLocationTracking,
    stopLocationTracking,
    resetStepTracking,
    exportData,
    importData,
    resetToDefaultData,
    clearAllData
  } = useHabit();

  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);
  const [issueCategory, setIssueCategory] = useState<IssueCategory>('bug');
  const [issueTitle, setIssueTitle] = useState('');
  const [issueDetails, setIssueDetails] = useState('');
  const [includeDeviceInfo, setIncludeDeviceInfo] = useState(true);
  const [issueCopied, setIssueCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Interactive FPS Motion Calibration Track state
  const [isMotionTestRunning, setIsMotionTestRunning] = useState(true);
  const [measuredFps, setMeasuredFps] = useState<number>(settings.targetFps);
  const [frameMs, setFrameMs] = useState<string>((1000 / settings.targetFps).toFixed(1));
  const [oscillationPos, setOscillationPos] = useState<number>(0.5);

  useEffect(() => {
    if (!isMotionTestRunning || settings.reduceMotion || showPrivacyPolicy) {
      setMeasuredFps(0);
      setFrameMs('0.0');
      return;
    }

    const minInterval = 1000 / Math.max(15, settings.targetFps);
    let lastDrawTime = 0;
    let windowStart = performance.now();
    let frameCount = 0;
    let rafId = 0;

    const speedFactor =
      settings.animationSpeed === 'instant'
        ? 0.0042
        : settings.animationSpeed === 'snappy'
        ? 0.0032
        : 0.0022;

    const loop = (now: number) => {
      if (lastDrawTime === 0 || now - lastDrawTime >= minInterval * 0.92) {
        lastDrawTime = now;
        frameCount += 1;

        const nextPos = 0.5 + 0.5 * Math.sin(now * speedFactor);
        setOscillationPos(nextPos);

        const elapsedWindow = now - windowStart;
        if (elapsedWindow >= 500) {
          const actualFps = Math.round((frameCount * 1000) / elapsedWindow);
          const avgMs = elapsedWindow / frameCount;
          setMeasuredFps(actualFps);
          setFrameMs(avgMs.toFixed(1));
          frameCount = 0;
          windowStart = now;
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isMotionTestRunning, settings.targetFps, settings.animationSpeed, settings.reduceMotion, showPrivacyPolicy]);

  const themeModes: { id: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Laptop }
  ];

  const accentKeys: AccentColor[] = ['vermilion', 'indigo', 'emerald', 'rose', 'amber', 'cyan'];
  const currentAccent = ACCENT_THEMES[settings.accentColor];

  const stepStatusLabel = !stepDiagnostics.permission
    ? 'Permission required'
    : !stepDiagnostics.sensorPresent
    ? 'No step sensor found'
    : !stepDiagnostics.ready
    ? 'Waiting for first reading'
    : 'Sensor active';

  const locationStatusLabel = !locationDiagnostics.permission
    ? 'Location permission required'
    : !locationDiagnostics.tracking
    ? 'Not tracking'
    : !locationDiagnostics.ready
    ? 'Waiting for GPS fix'
    : 'Location tracking active';

  const handleTestConfetti = () => {
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 }
      });
    } catch (_) {}
  };

  const handleTestVibration = () => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([40, 60, 40]);
      } catch (_) {}
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const success = importData(content);
        if (success) {
          setImportStatus('Backup restored.');
          setTimeout(() => setImportStatus(null), 3000);
        } else {
          setImportStatus('Invalid backup file format.');
          setTimeout(() => setImportStatus(null), 4000);
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const buildIssueBody = () => {
    const categoryLabel =
      ISSUE_CATEGORIES.find((category) => category.id === issueCategory)?.label ?? 'Report';
    const parts = [`### ${categoryLabel} report`, '', issueDetails.trim()];

    if (includeDeviceInfo) {
      const platform = Capacitor.getPlatform();
      parts.push(
        '',
        '### App details',
        '',
        `- App version: ${__APP_VERSION__}`,
        `- Platform: ${platform}`,
        `- Step counting method: ${
          settings.stepCountingMethod === 'sensor' ? 'Motion sensor' : 'Location (GPS)'
        }`,
        `- Device: ${typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown'}`
      );
    }

    return parts.join('\n');
  };

  const issueUrl = `https://github.com/7edhee/HabitStep/issues/new?title=${encodeURIComponent(
    issueTitle.trim()
  )}&body=${encodeURIComponent(buildIssueBody())}`;

  const canSubmitIssue = issueTitle.trim().length > 0 && issueDetails.trim().length > 0;

  const handleCopyIssue = async () => {
    const text = `${issueTitle.trim()}\n\n${buildIssueBody()}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setIssueCopied(true);
      setTimeout(() => setIssueCopied(false), 2500);
    } catch (_) {}
  };

  if (showPrivacyPolicy) {
    return <PrivacyPolicyScreen onBack={() => setShowPrivacyPolicy(false)} />;
  }

  return (
    <div className="pb-28 bg-[#E2E0DA] dark:bg-[#121212] min-h-full text-[#0A0A0A] dark:text-[#F2F0EB]">
      {/* Header */}
      <div className="px-6 pt-6 pb-5 border-b border-[#0A0A0A]/15 dark:border-white/15">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-[0.95] text-balance">
          App
          <br />
          Settings
        </h1>
        <p className="mt-2.5 text-xs font-medium text-[#0A0A0A]/55 dark:text-white/50">
          Display mode, frame rate pacing, stride calibration, and offline backups.
        </p>
      </div>

      <div>
        {/* 1. Theme & Accent Color */}
        <section className="px-5 py-6 border-b border-[#0A0A0A]/15 dark:border-white/15 space-y-6">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Appearance</h2>
            <p className="text-xs text-[#0A0A0A]/55 dark:text-white/50 mt-0.5">
              Switch between Stone Light, Obsidian Dark, or System preference.
            </p>
          </div>

          {/* Display Mode */}
          <div>
            <span className="block text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55 mb-2.5">
              Display Mode
            </span>
            <div className="grid grid-cols-3 border border-[#0A0A0A]/20 dark:border-white/20">
              {themeModes.map((mode, idx) => {
                const Icon = mode.icon;
                const isSelected = settings.themeMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    onClick={() => updateSettings({ themeMode: mode.id })}
                    className={`min-h-[48px] flex items-center justify-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                      idx < 2 ? 'border-r border-[#0A0A0A]/20 dark:border-white/20' : ''
                    } ${
                      isSelected
                        ? 'bg-[#0A0A0A] text-[#F2F0EB] dark:bg-[#F2F0EB] dark:text-[#0A0A0A]'
                        : 'hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{mode.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color Circles */}
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <span className="text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55">
                Primary Accent
              </span>
              <span className="text-xs font-semibold">{currentAccent.name}</span>
            </div>
            <div className="grid grid-cols-6 gap-3">
              {accentKeys.map((key) => {
                const theme = ACCENT_THEMES[key];
                const isSelected = settings.accentColor === key;
                return (
                  <button
                    key={key}
                    onClick={() => updateSettings({ accentColor: key })}
                    title={theme.name}
                    aria-label={theme.name}
                    className={`w-11 h-11 rounded-full flex items-center justify-center transition-transform cursor-pointer mx-auto ${
                      isSelected
                        ? 'ring-2 ring-offset-2 ring-offset-[#E2E0DA] dark:ring-offset-[#121212] ring-[#0A0A0A] dark:ring-white scale-110'
                        : 'hover:scale-105 opacity-85 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: theme.primaryHex }}
                  >
                    {isSelected && <Check className="w-4 h-4 text-white stroke-[2.5]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. Performance & FPS Controlling */}
        <section className="px-5 py-6 border-b border-[#0A0A0A]/15 dark:border-white/15 space-y-6">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Performance &amp; FPS</h2>
            <p className="text-xs text-[#0A0A0A]/55 dark:text-white/50 mt-0.5">
              Control animation frame rate cap, ring sweep cadence, and motion intensity.
            </p>
          </div>

          {/* Target Frame Rate Selector */}
          <div>
            <div className="flex items-baseline justify-between mb-2.5">
              <span className="text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55">
                Target Frame Rate
              </span>
              <span className="text-xs font-semibold tabular-nums">
                {settings.targetFps} FPS cap
              </span>
            </div>
            <div className="grid grid-cols-4 border border-[#0A0A0A]/20 dark:border-white/20">
              {FPS_OPTIONS.map((fps, idx) => {
                const isSelected = settings.targetFps === fps;
                return (
                  <button
                    key={fps}
                    type="button"
                    onClick={() => updateSettings({ targetFps: fps })}
                    className={`min-h-[48px] flex items-center justify-center text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      idx < FPS_OPTIONS.length - 1
                        ? 'border-r border-[#0A0A0A]/20 dark:border-white/20'
                        : ''
                    } ${
                      isSelected
                        ? `${currentAccent.bgClass} text-white`
                        : 'hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5'
                    }`}
                  >
                    {fps} FPS
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Motion Calibration Track */}
          <div className="border border-[#0A0A0A]/15 dark:border-white/15 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold block">Motion Calibration</span>
                <span className="text-[11px] text-[#0A0A0A]/55 dark:text-white/50 tabular-nums">
                  {settings.reduceMotion
                    ? 'Paused by Reduce Motion'
                    : isMotionTestRunning
                    ? `${measuredFps} FPS · ${frameMs} ms/frame`
                    : 'Paused'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsMotionTestRunning((prev) => !prev)}
                disabled={settings.reduceMotion}
                className="min-h-[44px] px-3.5 rounded-full border border-[#0A0A0A]/20 dark:border-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5 disabled:opacity-40"
              >
                {isMotionTestRunning && !settings.reduceMotion ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Test</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative h-8 flex items-center">
              <div className="w-full h-px bg-[#0A0A0A]/20 dark:bg-white/20" />
              <div
                className="absolute w-5 h-5 rounded-full -ml-2.5"
                style={{
                  left: `${8 + oscillationPos * 84}%`,
                  backgroundColor: currentAccent.primaryHex
                }}
              />
            </div>
          </div>

          {/* Animation Speed Selector */}
          <div>
            <span className="block text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55 mb-2.5">
              Transition Speed
            </span>
            <div className="grid grid-cols-3 border border-[#0A0A0A]/20 dark:border-white/20">
              {SPEED_OPTIONS.map((option, idx) => {
                const isSelected = settings.animationSpeed === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => updateSettings({ animationSpeed: option.id })}
                    className={`min-h-[48px] flex items-center justify-center text-xs font-semibold transition-colors cursor-pointer ${
                      idx < SPEED_OPTIONS.length - 1
                        ? 'border-r border-[#0A0A0A]/20 dark:border-white/20'
                        : ''
                    } ${
                      isSelected
                        ? 'bg-[#0A0A0A] text-[#F2F0EB] dark:bg-[#F2F0EB] dark:text-[#0A0A0A]'
                        : 'hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reduce Motion Toggle */}
          <div className="pt-1 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Reduce Motion</p>
              <p className="text-xs text-[#0A0A0A]/55 dark:text-white/50">
                Disable ring sweeps and CSS transitions
              </p>
            </div>
            <button
              type="button"
              aria-label="Toggle reduce motion"
              onClick={() => updateSettings({ reduceMotion: !settings.reduceMotion })}
              className={`min-h-[44px] px-4 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                settings.reduceMotion
                  ? `${currentAccent.bgClass} text-white`
                  : 'border border-[#0A0A0A]/25 dark:border-white/25 text-[#0A0A0A]/70 dark:text-white/70'
              }`}
            >
              {settings.reduceMotion ? 'On' : 'Off'}
            </button>
          </div>
        </section>

        {/* 3. Tracking & Feedback Preferences */}
        <section className="px-5 py-6 border-b border-[#0A0A0A]/15 dark:border-white/15 space-y-6">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Tracking &amp; Feedback</h2>
            <p className="text-xs text-[#0A0A0A]/55 dark:text-white/50 mt-0.5">
              Customize daily goals, stride calibration, and interaction cues.
            </p>
          </div>

          {/* Default Daily Step Goal */}
          <div>
            <label className="block text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55 mb-1.5">
              Daily Step Target
            </label>
            <div className="flex items-baseline gap-3">
              <input
                type="number"
                min="1000"
                step="500"
                value={stepGoal}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val) && val > 0) setStepGoal(val);
                }}
                className={`flex-1 bg-transparent border-b border-[#0A0A0A]/25 dark:border-white/25 py-2 text-2xl font-light tabular-nums focus:outline-none ${currentAccent.ringClass}`}
              />
              <span className="text-xs text-[#0A0A0A]/50 dark:text-white/45">steps / day</span>
            </div>
          </div>

          {/* Stride Length */}
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <label className="text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55">
                Stride Length
              </label>
              <span className="text-xs font-semibold tabular-nums">
                {settings.strideLengthCm} cm ({(settings.strideLengthCm / 100).toFixed(2)} m)
              </span>
            </div>
            <input
              type="range"
              min="50"
              max="110"
              step="1"
              value={settings.strideLengthCm}
              onChange={(e) => updateSettings({ strideLengthCm: parseInt(e.target.value, 10) })}
              className="w-full cursor-pointer"
              style={{ accentColor: currentAccent.primaryHex }}
            />
          </div>

          {/* Toggles */}
          <div className="divide-y divide-[#0A0A0A]/12 dark:divide-white/12">
            {/* Show Distance */}
            <div className="py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Distance &amp; Calorie Estimates</p>
                <p className="text-xs text-[#0A0A0A]/55 dark:text-white/50">Show km and kcal beneath step ring</p>
              </div>
              <button
                type="button"
                aria-label="Toggle distance and calories"
                onClick={() => updateSettings({ showDistance: !settings.showDistance })}
                className={`min-h-[44px] px-4 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  settings.showDistance
                    ? `${currentAccent.bgClass} text-white`
                    : 'border border-[#0A0A0A]/25 dark:border-white/25 text-[#0A0A0A]/70 dark:text-white/70'
                }`}
              >
                {settings.showDistance ? 'On' : 'Off'}
              </button>
            </div>

            {/* Confetti */}
            <div className="py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Milestone Confetti</p>
                <p className="text-xs text-[#0A0A0A]/55 dark:text-white/50">Celebrate reaching targets</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {settings.enableConfetti && (
                  <button
                    type="button"
                    onClick={handleTestConfetti}
                    className={`min-h-[44px] px-2 text-xs font-semibold ${currentAccent.textClass} hover:underline cursor-pointer`}
                  >
                    Test
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Toggle milestone confetti"
                  onClick={() => updateSettings({ enableConfetti: !settings.enableConfetti })}
                  className={`min-h-[44px] px-4 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    settings.enableConfetti
                      ? `${currentAccent.bgClass} text-white`
                      : 'border border-[#0A0A0A]/25 dark:border-white/25 text-[#0A0A0A]/70 dark:text-white/70'
                  }`}
                >
                  {settings.enableConfetti ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            {/* Vibration */}
            <div className="py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Haptic Vibration</p>
                <p className="text-xs text-[#0A0A0A]/55 dark:text-white/50">Tactile feedback on check-ins</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {settings.enableVibration && (
                  <button
                    type="button"
                    onClick={handleTestVibration}
                    className={`min-h-[44px] px-2 text-xs font-semibold ${currentAccent.textClass} hover:underline cursor-pointer`}
                  >
                    Test
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Toggle haptic vibration"
                  onClick={() => updateSettings({ enableVibration: !settings.enableVibration })}
                  className={`min-h-[44px] px-4 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    settings.enableVibration
                      ? `${currentAccent.bgClass} text-white`
                      : 'border border-[#0A0A0A]/25 dark:border-white/25 text-[#0A0A0A]/70 dark:text-white/70'
                  }`}
                >
                  {settings.enableVibration ? 'On' : 'Off'}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 4. Step Counting: method, diagnostics & calibration */}
      <section className="px-5 py-6 border-b border-[#0A0A0A]/15 dark:border-white/15 space-y-5">
        <div>
          <h2 className="text-base font-semibold tracking-tight">Step Counting</h2>
          <p className="text-xs text-[#0A0A0A]/55 dark:text-white/50 mt-0.5">
            Choose how steps are counted, and check the live status of the active method.
          </p>
        </div>

        {/* Counting method selector */}
        <div>
          <span className="block text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55 mb-2.5">
            Counting Method
          </span>
          <div className="grid grid-cols-2 border border-[#0A0A0A]/20 dark:border-white/20">
            <button
              type="button"
              onClick={() => updateSettings({ stepCountingMethod: 'sensor' })}
              className={`min-h-[52px] flex items-center justify-center gap-2 text-xs font-semibold border-r border-[#0A0A0A]/20 dark:border-white/20 transition-colors cursor-pointer ${
                settings.stepCountingMethod === 'sensor'
                  ? 'bg-[#0A0A0A] text-[#F2F0EB] dark:bg-[#F2F0EB] dark:text-[#0A0A0A]'
                  : 'hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5'
              }`}
            >
              <Footprints className="w-4 h-4" />
              <span>Motion Sensor</span>
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ stepCountingMethod: 'location' })}
              className={`min-h-[52px] flex items-center justify-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                settings.stepCountingMethod === 'location'
                  ? 'bg-[#0A0A0A] text-[#F2F0EB] dark:bg-[#F2F0EB] dark:text-[#0A0A0A]'
                  : 'hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5'
              }`}
            >
              <Navigation className="w-4 h-4" />
              <span>Location (GPS)</span>
            </button>
          </div>
          <p className="text-[11px] text-[#0A0A0A]/55 dark:text-white/50 mt-2">
            {settings.stepCountingMethod === 'sensor'
              ? "Uses the phone's motion coprocessor. Very low battery use and works indoors."
              : 'Converts GPS distance into steps using your stride length. Best outdoors; needs location permission.'}
          </p>
        </div>

        {settings.stepCountingMethod === 'sensor' ? (
          <div className="border border-[#0A0A0A]/15 dark:border-white/15 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Activity
                  className={`w-4 h-4 ${
                    stepStatusLabel === 'Sensor active'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-[#FA2A0A] dark:text-[#FF4B2B]'
                  }`}
                />
                <span className="text-sm font-medium">{stepStatusLabel}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Reset today's step count and re-sync from the sensor?")) {
                    resetStepTracking();
                  }
                }}
                className="min-h-[44px] px-3 rounded-full border border-[#0A0A0A]/20 dark:border-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#0A0A0A]/55 dark:text-white/50">Raw counter</span>
                <span className="font-semibold tabular-nums">
                  {stepDiagnostics.raw.toLocaleString()}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#0A0A0A]/55 dark:text-white/50">Boot count</span>
                <span className="font-semibold tabular-nums">{stepDiagnostics.bootCount}</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#0A0A0A]/55 dark:text-white/50">Sensor</span>
                <span className="font-semibold">
                  {stepDiagnostics.sensorPresent ? 'Present' : 'Not found'}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#0A0A0A]/55 dark:text-white/50">Permission</span>
                <span className="font-semibold">
                  {stepDiagnostics.permission ? 'Granted' : 'Missing'}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#0A0A0A]/55 dark:text-white/50">Last reading</span>
                <span className="font-semibold tabular-nums">
                  {stepDiagnostics.lastUpdate
                    ? new Date(stepDiagnostics.lastUpdate).toLocaleTimeString()
                    : '—'}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#0A0A0A]/55 dark:text-white/50">Ready</span>
                <span className="font-semibold">{stepDiagnostics.ready ? 'Yes' : 'Waiting'}</span>
              </div>
            </div>

            {stepDiagnostics.error && (
              <p className="text-[11px] text-[#FA2A0A] dark:text-[#FF4B2B] break-words">
                {stepDiagnostics.error}
              </p>
            )}
          </div>
        ) : (
          <div className="border border-[#0A0A0A]/15 dark:border-white/15 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <MapPin
                  className={`w-4 h-4 ${
                    locationStatusLabel === 'Location tracking active'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-[#FA2A0A] dark:text-[#FF4B2B]'
                  }`}
                />
                <span className="text-sm font-medium">{locationStatusLabel}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (locationDiagnostics.tracking) {
                      stopLocationTracking();
                    } else {
                      startLocationTracking();
                    }
                  }}
                  className="min-h-[44px] px-3 rounded-full border border-[#0A0A0A]/20 dark:border-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5"
                >
                  {locationDiagnostics.tracking ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Start</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Reset today's step count and GPS distance?")) {
                      resetStepTracking();
                    }
                  }}
                  className="min-h-[44px] px-3 rounded-full border border-[#0A0A0A]/20 dark:border-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#0A0A0A]/55 dark:text-white/50">Distance today</span>
                <span className="font-semibold tabular-nums">
                  {locationDiagnostics.distanceMeters >= 1000
                    ? `${(locationDiagnostics.distanceMeters / 1000).toFixed(2)} km`
                    : `${Math.round(locationDiagnostics.distanceMeters)} m`}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#0A0A0A]/55 dark:text-white/50">Accuracy</span>
                <span className="font-semibold tabular-nums">
                  {locationDiagnostics.accuracy > 0
                    ? `±${Math.round(locationDiagnostics.accuracy)} m`
                    : '—'}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#0A0A0A]/55 dark:text-white/50">Provider</span>
                <span className="font-semibold uppercase">
                  {locationDiagnostics.provider || '—'}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#0A0A0A]/55 dark:text-white/50">Permission</span>
                <span className="font-semibold">
                  {locationDiagnostics.permission ? 'Granted' : 'Missing'}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#0A0A0A]/55 dark:text-white/50">Last fix</span>
                <span className="font-semibold tabular-nums">
                  {locationDiagnostics.lastFix
                    ? new Date(locationDiagnostics.lastFix).toLocaleTimeString()
                    : '—'}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#0A0A0A]/55 dark:text-white/50">Tracking</span>
                <span className="font-semibold">
                  {locationDiagnostics.tracking ? 'Yes' : 'No'}
                </span>
              </div>
            </div>

            {locationDiagnostics.error && (
              <p className="text-[11px] text-[#FA2A0A] dark:text-[#FF4B2B] break-words">
                {locationDiagnostics.error}
              </p>
            )}
          </div>
        )}

        {settings.stepCountingMethod === 'sensor' ? (
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <label className="text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55">
                Step Calibration
              </label>
              <span className="text-xs font-semibold tabular-nums">
                ×{settings.stepCalibration.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min="0.5"
              max="1.5"
              step="0.01"
              value={settings.stepCalibration}
              onChange={(e) => updateSettings({ stepCalibration: parseFloat(e.target.value) })}
              className="w-full cursor-pointer"
              style={{ accentColor: currentAccent.primaryHex }}
            />
            <p className="text-[11px] text-[#0A0A0A]/55 dark:text-white/50 mt-1.5">
              Adjust if this app's count differs from your phone's health app. 1.00 means no change.
            </p>
          </div>
        ) : (
          <p className="text-[11px] text-[#0A0A0A]/55 dark:text-white/50">
            Steps are estimated from distance using your stride length ({settings.strideLengthCm} cm).
            Adjust it in the Distance section above for a more accurate count.
          </p>
        )}
      </section>

      {/* 5. Data & Backup */}
      <section className="px-5 py-6 border-b border-[#0A0A0A]/15 dark:border-white/15 space-y-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight">Data &amp; Offline Backup</h2>
          <p className="text-xs text-[#0A0A0A]/55 dark:text-white/50 mt-0.5">
            All habits, steps, and workouts remain offline on your device.
          </p>
        </div>

        {importStatus && (
          <p className={`text-xs font-semibold ${currentAccent.textClass}`}>
            {importStatus}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={exportData}
            className="min-h-[44px] px-5 rounded-full bg-[#0A0A0A] text-[#F2F0EB] dark:bg-[#F2F0EB] dark:text-[#0A0A0A] text-xs font-semibold flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-85"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-5 rounded-full border border-[#0A0A0A]/25 dark:border-white/25 text-xs font-semibold flex items-center gap-2 cursor-pointer hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5"
          >
            <Upload className="w-4 h-4" />
            <span>Restore JSON</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".json,application/json"
            className="hidden"
          />

          <button
            onClick={() => {
              if (window.confirm('Reset sample data to initial demonstration state?')) {
                resetToDefaultData();
              }
            }}
            className="min-h-[44px] px-4 text-xs font-medium text-[#0A0A0A]/65 dark:text-white/60 hover:text-[#0A0A0A] dark:hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo</span>
          </button>

          <button
            onClick={() => setShowClearConfirm(true)}
            className="min-h-[44px] px-4 text-xs font-medium text-[#FA2A0A] dark:text-[#FF4B2B] hover:underline flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All Data</span>
          </button>
        </div>
      </section>

      {/* 6. Privacy */}
      <section className="px-5 py-6 border-b border-[#0A0A0A]/15 dark:border-white/15 space-y-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight">Privacy</h2>
          <p className="text-xs text-[#0A0A0A]/55 dark:text-white/50 mt-0.5">
            We don't collect any data. Your habits, steps, and workouts stay on this device.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPrivacyPolicy(true)}
          className="w-full min-h-[52px] flex items-center justify-between gap-3 border border-[#0A0A0A]/15 dark:border-white/15 px-4 cursor-pointer hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold">
            <ShieldCheck className="w-4 h-4" style={{ color: currentAccent.primaryHex }} />
            <span>Read Privacy Policy</span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#0A0A0A]/45 dark:text-white/40" />
        </button>

        <p className="text-[11px] text-[#0A0A0A]/55 dark:text-white/50 leading-relaxed">
          No account, no analytics, no ads, no tracking. Step-sensor and optional location data
          are processed on-device only and never transmitted.
        </p>
      </section>

      {/* 7. Community & Support */}
      <section className="px-5 py-6 border-b border-[#0A0A0A]/15 dark:border-white/15 space-y-5">
        <div>
          <h2 className="text-base font-semibold tracking-tight">Community &amp; Support</h2>
          <p className="text-xs text-[#0A0A0A]/55 dark:text-white/50 mt-0.5">
            HabitStep is free and open source. Star the repository and report issues on GitHub.
          </p>
        </div>

        {/* Repository + star call to action */}
        <div className="border border-[#0A0A0A]/15 dark:border-white/15 p-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <Code2 className="w-4 h-4 shrink-0" style={{ color: currentAccent.primaryHex }} />
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-tight">7edhee/HabitStep</p>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-medium underline underline-offset-2 break-all text-[#0A0A0A]/60 dark:text-white/55"
              >
                github.com/7edhee/HabitStep
              </a>
            </div>
          </div>
          <p className="text-xs text-[#0A0A0A]/60 dark:text-white/55 leading-relaxed">
            If HabitStep helps you, please give the repository a star. It helps other people find
            the app and keeps development going.
          </p>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`w-full min-h-[48px] rounded-full flex items-center justify-center gap-2 text-xs font-semibold text-white transition-opacity hover:opacity-85 ${currentAccent.bgClass}`}
          >
            <Star className="w-4 h-4" />
            <span>Star on GitHub</span>
          </a>
        </div>

        {/* Issue report */}
        <div className="border border-[#0A0A0A]/15 dark:border-white/15 p-4 space-y-4">
          <div>
            <p className="text-sm font-semibold tracking-tight flex items-center gap-2">
              <Bug className="w-4 h-4" style={{ color: currentAccent.primaryHex }} />
              <span>Report an Issue</span>
            </p>
            <p className="text-[11px] text-[#0A0A0A]/55 dark:text-white/50 mt-1 leading-relaxed">
              Found a bug or have an idea? Write it here, then open it on GitHub. Nothing leaves
              your device until you tap the button.
            </p>
          </div>

          {/* Category */}
          <div>
            <span className="block text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55 mb-2">
              Category
            </span>
            <div className="grid grid-cols-3 border border-[#0A0A0A]/20 dark:border-white/20">
              {ISSUE_CATEGORIES.map((category, idx) => {
                const Icon = category.icon;
                const isSelected = issueCategory === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setIssueCategory(category.id)}
                    className={`min-h-[44px] flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      idx < ISSUE_CATEGORIES.length - 1
                        ? 'border-r border-[#0A0A0A]/20 dark:border-white/20'
                        : ''
                    } ${
                      isSelected
                        ? 'bg-[#0A0A0A] text-[#F2F0EB] dark:bg-[#F2F0EB] dark:text-[#0A0A0A]'
                        : 'hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{category.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="issue-title"
              className="block text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55 mb-1.5"
            >
              Title
            </label>
            <input
              id="issue-title"
              type="text"
              value={issueTitle}
              onChange={(e) => setIssueTitle(e.target.value)}
              maxLength={120}
              placeholder="Short summary of the problem"
              className="w-full bg-transparent border border-[#0A0A0A]/20 dark:border-white/20 px-3 py-2.5 text-sm focus:outline-none focus:border-[#0A0A0A]/50 dark:focus:border-white/50"
            />
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="issue-details"
              className="block text-xs font-medium text-[#0A0A0A]/60 dark:text-white/55 mb-1.5"
            >
              Description
            </label>
            <textarea
              id="issue-details"
              rows={4}
              value={issueDetails}
              onChange={(e) => setIssueDetails(e.target.value)}
              maxLength={4000}
              placeholder="What happened? What did you expect?"
              className="w-full bg-transparent border border-[#0A0A0A]/20 dark:border-white/20 px-3 py-2.5 text-sm leading-relaxed resize-y focus:outline-none focus:border-[#0A0A0A]/50 dark:focus:border-white/50"
            />
          </div>

          {/* Include diagnostics toggle */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium">Include app &amp; device details</p>
              <p className="text-[11px] text-[#0A0A0A]/55 dark:text-white/50">
                App version, platform, counting method, and device user agent.
              </p>
            </div>
            <button
              type="button"
              aria-label="Toggle app and device details"
              onClick={() => setIncludeDeviceInfo((prev) => !prev)}
              className={`min-h-[44px] px-4 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                includeDeviceInfo
                  ? `${currentAccent.bgClass} text-white`
                  : 'border border-[#0A0A0A]/25 dark:border-white/25 text-[#0A0A0A]/70 dark:text-white/70'
              }`}
            >
              {includeDeviceInfo ? 'On' : 'Off'}
            </button>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyIssue}
              disabled={!canSubmitIssue}
              className="min-h-[44px] px-4 rounded-full border border-[#0A0A0A]/25 dark:border-white/25 text-xs font-semibold flex items-center gap-2 cursor-pointer hover:bg-[#0A0A0A]/5 dark:hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {issueCopied ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span>{issueCopied ? 'Copied' : 'Copy Report'}</span>
            </button>

            <a
              href={canSubmitIssue ? issueUrl : undefined}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (!canSubmitIssue) e.preventDefault();
              }}
              aria-disabled={!canSubmitIssue}
              className={`min-h-[44px] px-4 rounded-full text-xs font-semibold flex items-center gap-2 text-white transition-opacity ${currentAccent.bgClass} ${
                canSubmitIssue ? 'hover:opacity-85' : 'opacity-40 cursor-not-allowed'
              }`}
            >
              <ExternalLink className="w-4 h-4" />
              <span>Open on GitHub</span>
            </a>
          </div>

          {!canSubmitIssue && (
            <p className="text-[11px] text-[#0A0A0A]/50 dark:text-white/45">
              Add a title and description to continue.
            </p>
          )}

          <a
            href={ISSUES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${currentAccent.textClass} hover:underline`}
          >
            <span>Browse existing issues</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      <SectionFooter />

      {/* Clear All Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[#E2E0DA] dark:bg-[#141414] text-[#0A0A0A] dark:text-[#F2F0EB] w-full max-w-sm p-6 border border-[#0A0A0A]/20 dark:border-white/15 space-y-4">
            <h3 className="text-lg font-semibold tracking-tight">Clear All Data?</h3>
            <p className="text-xs text-[#0A0A0A]/65 dark:text-white/60 leading-relaxed">
              This will permanently delete all habits, daily steps, streaks, and workout logs stored locally.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="min-h-[44px] px-4 text-xs font-semibold text-[#0A0A0A]/70 dark:text-white/70 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  clearAllData();
                  setShowClearConfirm(false);
                }}
                className="min-h-[44px] px-5 rounded-full text-xs font-semibold text-white bg-[#FA2A0A] hover:bg-[#D92106] cursor-pointer"
              >
                Clear Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
