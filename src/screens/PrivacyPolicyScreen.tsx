import React from 'react';
import { ArrowLeft, ShieldCheck, Lock, Database, Activity, MapPin, WifiOff, Trash2, ExternalLink } from 'lucide-react';
import { useHabit } from '../context/HabitContext';
import { ACCENT_THEMES } from '../utils/themeUtils';

interface PrivacyPolicyScreenProps {
  onBack: () => void;
}

const LAST_UPDATED = 'December 4, 2026';

interface PolicySection {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: React.ReactNode;
}

export const PrivacyPolicyScreen: React.FC<PrivacyPolicyScreenProps> = ({ onBack }) => {
  const { settings } = useHabit();
  const accent = ACCENT_THEMES[settings.accentColor];

  const sections: PolicySection[] = [
    {
      icon: ShieldCheck,
      title: 'What we collect',
      body: (
        <p>
          <strong>Nothing.</strong> HabitStep does not collect, transmit, sell, or share any
          personal data. There is no account, no sign-up, no analytics, no advertising, and no
          tracking of any kind.
        </p>
      )
    },
    {
      icon: Database,
      title: 'Where your data lives',
      body: (
        <p>
          Everything you enter — habits, daily step counts, streaks, workouts, goals, and
          settings — is stored only in your device's local app storage. It never leaves your
          phone unless you explicitly export a backup file yourself.
        </p>
      )
    },
    {
      icon: Activity,
      title: 'Activity recognition (step sensor)',
      body: (
        <p>
          With your permission, Android's activity-recognition permission lets the app read the
          device's built-in step counter. The raw count is processed on your device to show your
          daily steps. It is never sent anywhere.
        </p>
      )
    },
    {
      icon: MapPin,
      title: 'Location (optional GPS mode)',
      body: (
        <p>
          If you choose <strong>Location (GPS)</strong> as your counting method, the app uses your
          device's location to measure walking distance and estimate steps. Location is processed
          entirely on your device, is not stored as a history of places, and is never transmitted.
          The motion-sensor method does not require location at all.
        </p>
      )
    },
    {
      icon: WifiOff,
      title: 'Network & third parties',
      body: (
        <p>
          HabitStep works fully offline and does not send data to any server. We do not use
          third-party analytics, crash reporting, advertising networks, or cloud services, and we
          do not share data with anyone.
        </p>
      )
    },
    {
      icon: Trash2,
      title: 'Your control',
      body: (
        <p>
          You can export a JSON backup, restore one, or permanently delete all local data at any
          time from <strong>Settings → Data &amp; Offline Backup</strong>. Uninstalling the app also
          removes its local data.
        </p>
      )
    },
    {
      icon: Lock,
      title: 'Security & children',
      body: (
        <p>
          Because no data is collected or transmitted, there is no personal data on our servers to
          protect. The app does not knowingly collect information from anyone, including children
          under 13.
        </p>
      )
    }
  ];

  return (
    <div className="pb-24 bg-[#E2E0DA] dark:bg-[#121212] min-h-full text-[#0A0A0A] dark:text-[#F2F0EB]">
      {/* Header */}
      <div className="px-5 pt-5 pb-5 border-b border-[#0A0A0A]/15 dark:border-white/15">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] -ml-2 px-2 flex items-center gap-1.5 text-xs font-semibold text-[#0A0A0A]/65 dark:text-white/60 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Settings</span>
        </button>
        <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-[0.95] text-balance">
          Privacy
          <br />
          Policy
        </h1>
        <p className="mt-2.5 text-xs font-medium text-[#0A0A0A]/55 dark:text-white/50">
          Last updated: {LAST_UPDATED}
        </p>
      </div>

      {/* Headline promise */}
      <div className="px-5 pt-6">
        <div
          className="flex items-start gap-3 border border-[#0A0A0A]/15 dark:border-white/15 p-4"
          style={{ borderLeftColor: accent.primaryHex, borderLeftWidth: 4 }}
        >
          <ShieldCheck className="w-5 h-5 mt-0.5 shrink-0" style={{ color: accent.primaryHex }} />
          <div>
            <p className="text-sm font-semibold tracking-tight">We don't collect any data.</p>
            <p className="mt-1 text-xs text-[#0A0A0A]/60 dark:text-white/55 leading-relaxed">
              HabitStep is a fully offline app. Your habits, steps, and workouts stay on your
              device — always.
            </p>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="px-5 py-6 space-y-6">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <div key={section.title} className="flex items-start gap-3">
              <Icon className="w-4 h-4 mt-0.5 shrink-0 text-[#0A0A0A]/55 dark:text-white/50" />
              <div>
                <h2 className="text-sm font-semibold tracking-tight">{section.title}</h2>
                <div className="mt-1 text-xs text-[#0A0A0A]/65 dark:text-white/60 leading-relaxed [&_strong]:font-semibold [&_strong]:text-[#0A0A0A] dark:[&_strong]:text-[#F2F0EB]">
                  {section.body}
                </div>
              </div>
            </div>
          );
        })}

        <div className="flex items-start gap-3">
          <ExternalLink className="w-4 h-4 mt-0.5 shrink-0 text-[#0A0A0A]/55 dark:text-white/50" />
          <div>
            <h2 className="text-sm font-semibold tracking-tight">Contact</h2>
            <p className="mt-1 text-xs text-[#0A0A0A]/65 dark:text-white/60 leading-relaxed">
              Questions about this policy? Open an issue at{' '}
              <a
                href="https://github.com/7edhee/HabitStep/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline underline-offset-2"
                style={{ color: accent.primaryHex }}
              >
                github.com/7edhee/HabitStep/issues
              </a>
              .
            </p>
          </div>
        </div>

        <p className="text-[11px] text-[#0A0A0A]/50 dark:text-white/45 leading-relaxed">
          This policy applies to the HabitStep Android app. If it changes, the updated version
          will be included in a future app update and reflected by the date above.
        </p>
      </div>

      {/* Footer action */}
      <div className="px-5">
        <button
          type="button"
          onClick={onBack}
          className="w-full min-h-[48px] rounded-full bg-[#0A0A0A] text-[#F2F0EB] dark:bg-[#F2F0EB] dark:text-[#0A0A0A] text-sm font-semibold cursor-pointer transition-opacity hover:opacity-85"
        >
          Back to Settings
        </button>
      </div>
    </div>
  );
};
