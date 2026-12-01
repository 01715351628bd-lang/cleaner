export type LanguageCode = 'en' | 'bn';

export type MobileTab = 'home' | 'apps' | 'settings';

export type WorkbenchView = 'prototype' | 'source' | 'architecture' | 'qa';

export type DeviceScenarioId =
  | 'default_redmi'
  | 'partial_clear'
  | 'empty_cache'
  | 'low_storage'
  | 'clear_failure';

export type CacheClearStatus = 'success' | 'partial_success' | 'failure' | 'nothing_to_clear';

export interface DeviceTelemetry {
  model: string;
  manufacturer: string;
  androidVersion: string;
  sdkInt: number;
  romSkin: string;
  storageTotalBytes: number;
  storageUsedBytes: number;
  ramTotalBytes: number;
  ramUsedBytes: number;
  batteryPercent: number;
  batteryCharging: boolean;
  batterySource: string;
  batteryTempC: number;
}

export interface OwnCacheFile {
  id: string;
  name: string;
  sizeBytes: number;
  locked?: boolean;
}

export interface CacheClearResult {
  status: CacheClearStatus;
  filesScanned: number;
  filesDeleted: number;
  failedFiles: number;
  actualBytesCleared: number;
  preCacheBytes: number;
  postCacheBytes: number;
  preAvailableStorageBytes: number;
  postAvailableStorageBytes: number;
  timestampMs: number;
}

export interface InstalledApp {
  packageName: string;
  appName: string;
  versionName: string;
  isSystemApp: boolean;
  accentHex: string;
}

export interface CleaningHistoryEntry {
  id: string;
  timestampMs: number;
  filesScanned: number;
  filesDeleted: number;
  actualBytesDeleted: number;
  category: string;
  status: 'Success' | 'Partial Success' | 'Failure' | 'Already Clean';
}
