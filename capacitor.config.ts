import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.example.habitstep',
  appName: 'HabitStep',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#E2E0DA'
  }
};

export default config;
