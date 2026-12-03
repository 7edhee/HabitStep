import React, { useState } from 'react';
import { HabitProvider, useHabit } from './context/HabitContext';
import { TabType } from './types';
import { BottomBar } from './components/BottomBar';
import { TodayScreen } from './screens/TodayScreen';
import { HabitsScreen } from './screens/HabitsScreen';
import { StatsScreen } from './screens/StatsScreen';
import { AnalyticsScreen } from './screens/AnalyticsScreen';
import { SettingsScreen } from './screens/SettingsScreen';

export const HabitStepApp: React.FC = () => {
  const [tab, setTab] = useState<TabType>('today');
  const { isDarkMode } = useHabit();

  return (
    <div
      className={`h-screen flex justify-center overflow-hidden transition-colors duration-200 ${
        isDarkMode
          ? 'dark bg-[#050505] text-[#F2F0EB]'
          : 'bg-[#CBC8C0] text-[#0A0A0A]'
      }`}
    >
      {/* Android Mobile Portrait App Shell */}
      <div className="w-full max-w-md h-screen bg-[#E2E0DA] dark:bg-[#121212] flex flex-col relative shadow-2xl border-x border-[#0A0A0A]/15 dark:border-white/15 transition-colors duration-200">
        <main className="flex-1 overflow-y-auto overscroll-y-contain">
          {tab === 'today' && (
            <TodayScreen
              onGoToHabits={() => setTab('habits')}
              onGoToSettings={() => setTab('settings')}
            />
          )}
          {tab === 'habits' && <HabitsScreen onGoToToday={() => setTab('today')} />}
          {tab === 'stats' && <StatsScreen />}
          {tab === 'analytics' && <AnalyticsScreen />}
          {tab === 'settings' && <SettingsScreen />}
        </main>

        <BottomBar selectedTab={tab} onSelectTab={(newTab) => setTab(newTab)} />
      </div>
    </div>
  );
};

export default function App() {
  return (
    <HabitProvider>
      <HabitStepApp />
    </HabitProvider>
  );
}
