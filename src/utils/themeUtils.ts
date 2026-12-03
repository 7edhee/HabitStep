import { AccentColor } from '../types';

export interface AccentThemeConfig {
  name: string;
  primaryHex: string;
  deepHex: string;
  surfaceHex: string;
  bgClass: string;
  hoverBgClass: string;
  textClass: string;
  borderClass: string;
  ringClass: string;
}

export const ACCENT_THEMES: Record<AccentColor, AccentThemeConfig> = {
  vermilion: {
    name: 'Signal Vermilion',
    primaryHex: '#FA2A0A',
    deepHex: '#B81806',
    surfaceHex: '#EB462B',
    bgClass: 'bg-[#FA2A0A]',
    hoverBgClass: 'hover:bg-[#E02206]',
    textClass: 'text-[#FA2A0A] dark:text-[#FF4B2B]',
    borderClass: 'border-[#FA2A0A]',
    ringClass: 'focus:border-[#FA2A0A]'
  },
  indigo: {
    name: 'Cobalt Blueprint',
    primaryHex: '#2541E8',
    deepHex: '#1628A3',
    surfaceHex: '#2E4BF0',
    bgClass: 'bg-[#2541E8]',
    hoverBgClass: 'hover:bg-[#1D35C7]',
    textClass: 'text-[#2541E8] dark:text-[#5B74FF]',
    borderClass: 'border-[#2541E8]',
    ringClass: 'focus:border-[#2541E8]'
  },
  emerald: {
    name: 'Swiss Viridian',
    primaryHex: '#058C52',
    deepHex: '#035E37',
    surfaceHex: '#0A9E5E',
    bgClass: 'bg-[#058C52]',
    hoverBgClass: 'hover:bg-[#047544]',
    textClass: 'text-[#058C52] dark:text-[#23C47D]',
    borderClass: 'border-[#058C52]',
    ringClass: 'focus:border-[#058C52]'
  },
  rose: {
    name: 'Crimson Ink',
    primaryHex: '#D91B42',
    deepHex: '#9E102D',
    surfaceHex: '#E0244A',
    bgClass: 'bg-[#D91B42]',
    hoverBgClass: 'hover:bg-[#BF1538]',
    textClass: 'text-[#D91B42] dark:text-[#FF476D]',
    borderClass: 'border-[#D91B42]',
    ringClass: 'focus:border-[#D91B42]'
  },
  amber: {
    name: 'Ochre Signal',
    primaryHex: '#D96B08',
    deepHex: '#9E4C03',
    surfaceHex: '#E8760E',
    bgClass: 'bg-[#D96B08]',
    hoverBgClass: 'hover:bg-[#BA5B05]',
    textClass: 'text-[#D96B08] dark:text-[#FFA033]',
    borderClass: 'border-[#D96B08]',
    ringClass: 'focus:border-[#D96B08]'
  },
  cyan: {
    name: 'Ultramarine Teal',
    primaryHex: '#07829B',
    deepHex: '#04596B',
    surfaceHex: '#0B93AE',
    bgClass: 'bg-[#07829B]',
    hoverBgClass: 'hover:bg-[#066D82]',
    textClass: 'text-[#07829B] dark:text-[#26BDD9]',
    borderClass: 'border-[#07829B]',
    ringClass: 'focus:border-[#07829B]'
  }
};
