import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // Left as-is deliberately: the generated Android project's package
  // directories and applicationId are already derived from this. Changing it
  // now would desync the native project for no functional benefit — only the
  // display name (below) needed to change.
  appId: 'com.usefulapp.azureawsguide',
  appName: 'CrossCloud Academy',
  webDir: 'www'
};

export default config;
