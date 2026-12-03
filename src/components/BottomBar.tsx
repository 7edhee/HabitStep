import React from 'react';
import { TabType } from '../types';
import { useHabit } from '../context/HabitContext';
import { ACCENT_THEMES } from '../utils/themeUtils';
import { Calendar, CheckSquare, BarChart2, Layers, Settings } from 'lucide-react';

interface BottomBarProps {
  selectedTab: TabType;
  onSelectTab: (tab: TabType) => void;
}

export const BottomBar: React.FC<BottomBarProps> = ({ selectedTab, onSelectTab }) => {
  const { settings } = useHabit();
  const currentAccent = ACCENT_THEMES[settings.accentColor];
  const isAnalyticsActive = selectedTab === 'analytics';

  const tabs: { id: TabType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'today', label: 'Today', icon: Calendar },
    { id: 'habits', label: 'Habits', icon: CheckSquare },
    { id: 'stats', label: 'Stats', icon: BarChart2 },
    { id: 'analytics', label: 'Analytics', icon: Layers },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className={`fixed bottom-0 left-0 right-0 max-w-md mx-auto backdrop-blur-md border-t border-x z-30 transition-colors ${
        isAnalyticsActive
          ? 'bg-[#080808]/95 border-white/15 text-[#F5F4F0]'
          : 'bg-[#E2E0DA]/95 dark:bg-[#121212]/95 border-[#0A0A0A]/15 dark:border-white/15'
      }`}
    >
      <div className="grid grid-cols-5 h-16">
        {tabs.map((tab, idx) => {
          const Icon = tab.icon;
          const isSelected = selectedTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center transition-colors cursor-pointer whitespace-nowrap shrink-0 relative ${
                idx < tabs.length - 1
                  ? isAnalyticsActive
                    ? 'border-r border-white/10'
                    : 'border-r border-[#0A0A0A]/10 dark:border-white/10'
                  : ''
              } ${
                isSelected
                  ? isAnalyticsActive
                    ? 'text-white font-semibold'
                    : 'text-[#0A0A0A] dark:text-[#F2F0EB] font-semibold'
                  : isAnalyticsActive
                  ? 'text-white/45 hover:text-white font-medium'
                  : 'text-[#0A0A0A]/45 dark:text-white/45 hover:text-[#0A0A0A] dark:hover:text-white font-medium'
              }`}
            >
              <Icon
                className={`w-[18px] h-[18px] mb-1 transition-colors ${
                  isSelected ? currentAccent.textClass : ''
                }`}
              />
              <span className="text-[10px] leading-none tracking-tight">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
