export type LanguageCode = 'en' | 'bn';

export type MobileTab = 'home' | 'cleaner' | 'storage' | 'apps' | 'settings';

export type WorkbenchView = 'prototype' | 'source' | 'architecture' | 'qa';

export type FileCategory =
  | 'temp_junk'
  | 'old_download'
  | 'leftover'
  | 'image'
  | 'video'
  | 'audio'
  | 'document'
  | 'other';

export type LargeFileSort = 'largest' | 'smallest' | 'newest' | 'oldest';

export type DeviceScenarioId =
  | 'default_redmi'
  | 'permission_denied'
  | 'low_storage'
  | 'empty_storage'
  | 'miui_missing_intent';

export interface DeviceTelemetry {
  model: string;
  manufacturer: string;
  androidVersion: string;
  sdkInt: number;
  romSkin: string;
  storageTotalBytes: number;
  storageSystemUsedBytes: number;
  ramTotalBytes: number;
  ramUsedBytes: number;
  batteryPercent: number;
  batteryCharging: boolean;
  batterySource: string;
  batteryTempC: number;
}

export interface ScannableFile {
  id: string;
  name: string;
  location: string;
  sizeBytes: number;
  lastModifiedMs: number;
  category: FileCategory;
  sha256?: string;
  isProtected?: boolean;
  requiresMediaStorePrompt?: boolean;
  willFailDelete?: boolean;
  previewSummary: string;
  selected: boolean;
}

export interface DuplicateGroup {
  sha256: string;
  fileSizeBytes: number;
  category: FileCategory;
  items: ScannableFile[];
}

export interface EmptyFolder {
  id: string;
  name: string;
  path: string;
  hasHiddenContent: boolean;
  isProtected: boolean;
  selected: boolean;
}

export interface InstalledApp {
  packageName: string;
  appName: string;
  versionName: string;
  isSystemApp: boolean;
  estimatedAppSizeBytes: number;
  estimatedCacheNote: string;
  accentHex: string;
}

export interface CleaningHistoryEntry {
  id: string;
  timestampMs: number;
  filesScanned: number;
  filesDeleted: number;
  actualBytesDeleted: number;
  category: string;
  status: 'Completed' | 'Completed with Skips';
}

export interface CleaningReport {
  totalScannedFiles: number;
  totalEligibleFiles: number;
  totalDeletedFiles: number;
  actualBytesRecovered: number;
  skippedFiles: number;
  failedOperations: number;
  systemCacheRequestStatus: string;
  category: string;
  timestampMs: number;
}
