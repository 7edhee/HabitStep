import React from 'react';

interface SectionFooterProps {
  variant?: 'default' | 'studio';
}

export const SectionFooter: React.FC<SectionFooterProps> = ({ variant = 'default' }) => {
  const isStudio = variant === 'studio';

  return (
    <footer
      className={`px-6 py-5 border-t text-center ${
        isStudio
          ? 'border-white/10 text-white/45'
          : 'border-[#0A0A0A]/12 dark:border-white/12 text-[#0A0A0A]/45 dark:text-white/45'
      }`}
    >
      <p className="text-[11px] font-medium tracking-tight">Made By 7edhee</p>
    </footer>
  );
};
