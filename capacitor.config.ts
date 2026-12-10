import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.diatracker.insights',
  appName: 'DiaTracker Insights',
  webDir: 'out',
  server: {
    url: 'https://diatracker-insights.vercel.app',
    cleartext: true,
  },
  android: {
    backgroundColor: '#0a0a0a',
    allowMixedContent: true,
  },
};

export default config;
