import {
  DeviceScenarioId,
  DeviceTelemetry,
  InstalledApp,
  OwnCacheFile
} from '../types/cleaner';

const GB = 1024 * 1024 * 1024;
const MB = 1024 * 1024;

export const BASE_REDMI_TELEMETRY: DeviceTelemetry = {
  model: 'Redmi Note 9 Pro Max',
  manufacturer: 'Xiaomi',
  androidVersion: '12',
  sdkInt: 31,
  romSkin: 'MIUI 13.0.4 Global',
  storageTotalBytes: 128 * GB,
  storageUsedBytes: 76.8 * GB,
  ramTotalBytes: 6 * GB,
  ramUsedBytes: 3.7 * GB,
  batteryPercent: 78,
  batteryCharging: false,
  batterySource: 'On Battery',
  batteryTempC: 33.4
};

export const INITIAL_OWN_CACHE_FILES: OwnCacheFile[] = [
  { id: 'cache-1', name: 'image_manager_disk_cache.0', sizeBytes: 42.4 * MB },
  { id: 'cache-2', name: 'compose_shader_cache.bin', sizeBytes: 18.6 * MB },
  { id: 'cache-3', name: 'http_response_cache.tmp', sizeBytes: 11.2 * MB }
];

export const INITIAL_INSTALLED_APPS: InstalledApp[] = [
  {
    packageName: 'com.whatsapp',
    appName: 'WhatsApp',
    versionName: '2.26.21.78',
    isSystemApp: false,
    accentHex: '#10B981'
  },
  {
    packageName: 'com.google.android.youtube',
    appName: 'YouTube',
    versionName: '19.44.39',
    isSystemApp: true,
    accentHex: '#EF4444'
  },
  {
    packageName: 'com.android.chrome',
    appName: 'Google Chrome',
    versionName: '130.0.6723.102',
    isSystemApp: true,
    accentHex: '#38BDF8'
  },
  {
    packageName: 'org.telegram.messenger',
    appName: 'Telegram',
    versionName: '11.4.2',
    isSystemApp: false,
    accentHex: '#0EA5E9'
  },
  {
    packageName: 'com.spotify.music',
    appName: 'Spotify',
    versionName: '8.9.94.470',
    isSystemApp: false,
    accentHex: '#22C55E'
  },
  {
    packageName: 'com.miui.gallery',
    appName: 'MIUI Gallery',
    versionName: '3.6.2.10',
    isSystemApp: true,
    accentHex: '#F59E0B'
  }
];

export const SCENARIO_LABELS: Record<DeviceScenarioId, { label: string; description: string }> = {
  default_redmi: {
    label: 'Redmi Note 9 Pro Max (Default)',
    description: '128 GB internal storage, Android 12 (API 31), 72.2 MB own app cache ready to clear.'
  },
  partial_clear: {
    label: 'Partial Clear (Locked Cache File)',
    description: '2 cache files delete cleanly while 1 active cache file stays locked (Partial Success).'
  },
  empty_cache: {
    label: 'Cache Already Empty (0 B)',
    description: 'Zero files inside cacheDir/externalCacheDir — reports Already Clean with 0 B cleared.'
  },
  low_storage: {
    label: 'Low Available Storage (<5% Free)',
    description: 'Simulates 122.4 GB used / 128 GB total with high internal storage utilization.'
  },
  clear_failure: {
    label: 'Cache Clear Failure (All Locked)',
    description: 'Simulates OS file-lock denial across cache files and accurately reports 0 B cleared.'
  }
};
