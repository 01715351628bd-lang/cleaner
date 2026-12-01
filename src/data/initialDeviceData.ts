import {
  DeviceScenarioId,
  DeviceTelemetry,
  EmptyFolder,
  InstalledApp,
  ScannableFile
} from '../types/cleaner';

const GB = 1024 * 1024 * 1024;
const MB = 1024 * 1024;
const NOW = Date.now();

export const BASE_REDMI_TELEMETRY: DeviceTelemetry = {
  model: 'Redmi Note 9 Pro Max',
  manufacturer: 'Xiaomi',
  androidVersion: '12',
  sdkInt: 31,
  romSkin: 'MIUI 13.0.4 Global',
  storageTotalBytes: 128 * GB,
  storageSystemUsedBytes: 76.4 * GB,
  ramTotalBytes: 6 * GB,
  ramUsedBytes: 3.7 * GB,
  batteryPercent: 78,
  batteryCharging: false,
  batterySource: 'On Battery',
  batteryTempC: 33.4
};

export const INITIAL_SCANNABLE_FILES: ScannableFile[] = [
  // Eligible Junk & Leftovers
  {
    id: 'junk-1',
    name: 'glide_image_disk_cache.tmp',
    location: 'App Cache / image_manager_disk_cache',
    sizeBytes: 148 * MB,
    lastModifiedMs: NOW - 3600_000 * 5,
    category: 'temp_junk',
    previewSummary: 'App temporary decoded bitmap buffer (.tmp). Safe to remove.',
    selected: true
  },
  {
    id: 'junk-2',
    name: 'okhttp_network_trace.log',
    location: 'Download / Logs / okhttp_network_trace.log',
    sizeBytes: 42.6 * MB,
    lastModifiedMs: NOW - 86400_000 * 3,
    category: 'temp_junk',
    previewSummary: 'Plain-text HTTP diagnostic log (.log) in Downloads.',
    selected: true
  },
  {
    id: 'junk-3',
    name: 'miui_gallery_thumbs.bak',
    location: 'Download / Temp / miui_gallery_thumbs.bak',
    sizeBytes: 86.2 * MB,
    lastModifiedMs: NOW - 86400_000 * 7,
    category: 'leftover',
    previewSummary: 'Stale backup index (.bak) outside protected DCIM folder.',
    selected: true
  },
  {
    id: 'junk-4',
    name: 'invoice_draft_2025.tmp',
    location: 'Download / invoice_draft_2025.tmp',
    sizeBytes: 19.4 * MB,
    lastModifiedMs: NOW - 86400_000 * 18,
    category: 'old_download',
    previewSummary: 'Abandoned temporary export file (.tmp).',
    selected: true
  },
  {
    id: 'junk-5',
    name: 'corrupted_partial_update.chk',
    location: 'Download / corrupted_partial_update.chk',
    sizeBytes: 64.0 * MB,
    lastModifiedMs: NOW - 86400_000 * 11,
    category: 'leftover',
    willFailDelete: true, // Used to test Module 12 & 16 failed/skipped reporting honestly
    previewSummary: 'Locked partial transfer (.chk) — simulates OS write-lock failure.',
    selected: true
  },
  // Duplicate Images (SHA-256 identical)
  {
    id: 'dup-img-1',
    name: 'IMG_20261112_164209.jpg',
    location: 'DCIM / Camera / IMG_20261112_164209.jpg',
    sizeBytes: 6.4 * MB,
    lastModifiedMs: NOW - 86400_000 * 14,
    category: 'image',
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    requiresMediaStorePrompt: true,
    previewSummary: '4000x3000 JPEG · Redmi Note 9 Pro Max 64MP Quad Bayer',
    selected: false // Kept by default!
  },
  {
    id: 'dup-img-2',
    name: 'IMG_20261112_164209(1).jpg',
    location: 'Download / IMG_20261112_164209(1).jpg',
    sizeBytes: 6.4 * MB,
    lastModifiedMs: NOW - 86400_000 * 13,
    category: 'image',
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    requiresMediaStorePrompt: true,
    previewSummary: 'Exact SHA-256 byte-for-byte duplicate JPEG copy.',
    selected: true
  },
  {
    id: 'dup-img-3',
    name: 'IMG_20261112_copy_share.jpg',
    location: 'Pictures / Shared / IMG_20261112_copy_share.jpg',
    sizeBytes: 6.4 * MB,
    lastModifiedMs: NOW - 86400_000 * 12,
    category: 'image',
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    requiresMediaStorePrompt: true,
    previewSummary: 'Exact SHA-256 byte-for-byte duplicate JPEG copy.',
    selected: true
  },
  // Duplicate Documents (SHA-256 identical)
  {
    id: 'dup-doc-1',
    name: 'Redmi_Warranty_Card.pdf',
    location: 'Documents / Redmi_Warranty_Card.pdf',
    sizeBytes: 12.8 * MB,
    lastModifiedMs: NOW - 86400_000 * 25,
    category: 'document',
    sha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    requiresMediaStorePrompt: true,
    previewSummary: 'PDF Document · 14 pages · Verified original copy.',
    selected: false
  },
  {
    id: 'dup-doc-2',
    name: 'Redmi_Warranty_Card_copy.pdf',
    location: 'Download / Redmi_Warranty_Card_copy.pdf',
    sizeBytes: 12.8 * MB,
    lastModifiedMs: NOW - 86400_000 * 20,
    category: 'document',
    sha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    requiresMediaStorePrompt: true,
    previewSummary: 'Duplicate PDF copy matching SHA-256 digest.',
    selected: true
  },
  // Duplicate Audio
  {
    id: 'dup-aud-1',
    name: 'Voice_Note_Meeting_04.m4a',
    location: 'Music / Recordings / Voice_Note_Meeting_04.m4a',
    sizeBytes: 18.5 * MB,
    lastModifiedMs: NOW - 86400_000 * 8,
    category: 'audio',
    sha256: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    requiresMediaStorePrompt: true,
    previewSummary: 'AAC M4A Audio · 18m 42s · 128 kbps',
    selected: false
  },
  {
    id: 'dup-aud-2',
    name: 'Voice_Note_Meeting_04_fwd.m4a',
    location: 'Download / Voice_Note_Meeting_04_fwd.m4a',
    sizeBytes: 18.5 * MB,
    lastModifiedMs: NOW - 86400_000 * 6,
    category: 'audio',
    sha256: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    requiresMediaStorePrompt: true,
    previewSummary: 'Exact duplicate audio file in Downloads.',
    selected: true
  },
  // Large Files
  {
    id: 'large-1',
    name: 'VID_20261124_4K_Trip.mp4',
    location: 'DCIM / Camera / VID_20261124_4K_Trip.mp4',
    sizeBytes: 1.42 * GB,
    lastModifiedMs: NOW - 86400_000 * 6,
    category: 'video',
    requiresMediaStorePrompt: true,
    previewSummary: '4K 30fps H.264 Video · 04:18 duration',
    selected: false
  },
  {
    id: 'large-2',
    name: 'ScreenRecord_GameSession.mp4',
    location: 'Movies / ScreenRecorder / ScreenRecord_GameSession.mp4',
    sizeBytes: 685 * MB,
    lastModifiedMs: NOW - 86400_000 * 10,
    category: 'video',
    requiresMediaStorePrompt: true,
    previewSummary: '1080p 60fps MIUI Screen Recording',
    selected: false
  },
  {
    id: 'large-3',
    name: 'Offline_Lecture_Archive.zip',
    location: 'Download / Offline_Lecture_Archive.zip',
    sizeBytes: 410 * MB,
    lastModifiedMs: NOW - 86400_000 * 28,
    category: 'other',
    requiresMediaStorePrompt: false,
    previewSummary: 'Compressed archive in Downloads folder',
    selected: false
  },
  {
    id: 'large-4',
    name: 'Podcast_Episode_Lossless.flac',
    location: 'Music / Podcasts / Podcast_Episode_Lossless.flac',
    sizeBytes: 192 * MB,
    lastModifiedMs: NOW - 86400_000 * 4,
    category: 'audio',
    requiresMediaStorePrompt: true,
    previewSummary: '24-bit FLAC Audio · 38:15 duration',
    selected: false
  },
  {
    id: 'large-5',
    name: 'Architecture_Specs_Full.pdf',
    location: 'Documents / Architecture_Specs_Full.pdf',
    sizeBytes: 74 * MB,
    lastModifiedMs: NOW - 86400_000 * 2,
    category: 'document',
    requiresMediaStorePrompt: true,
    previewSummary: 'PDF Technical Manual · 212 pages',
    selected: false
  },
  {
    id: 'large-6',
    name: 'PANORAMA_Sundarbans.dng',
    location: 'DCIM / Camera / PANORAMA_Sundarbans.dng',
    sizeBytes: 48 * MB,
    lastModifiedMs: NOW - 86400_000 * 16,
    category: 'image',
    requiresMediaStorePrompt: true,
    previewSummary: 'RAW DNG Image · 9248x6936',
    selected: false
  }
];

export const INITIAL_EMPTY_FOLDERS: EmptyFolder[] = [
  {
    id: 'ef-1',
    name: 'OldExports',
    path: 'Download / OldExports',
    hasHiddenContent: false,
    isProtected: false,
    selected: true
  },
  {
    id: 'ef-2',
    name: 'TempUnzipped',
    path: 'Download / TempUnzipped',
    hasHiddenContent: false,
    isProtected: false,
    selected: true
  },
  {
    id: 'ef-3',
    name: 'WhatsApp Stickers Cache',
    path: 'Pictures / WhatsApp Stickers Cache',
    hasHiddenContent: true, // Contains .nomedia — must NEVER be deleted as empty!
    isProtected: true,
    selected: false
  }
];

export const INITIAL_INSTALLED_APPS: InstalledApp[] = [
  {
    packageName: 'com.whatsapp',
    appName: 'WhatsApp',
    versionName: '2.26.21.78',
    isSystemApp: false,
    estimatedAppSizeBytes: 184 * MB,
    estimatedCacheNote: 'Manage cache via Android App Storage Settings',
    accentHex: '#10B981'
  },
  {
    packageName: 'com.google.android.youtube',
    appName: 'YouTube',
    versionName: '19.44.39',
    isSystemApp: true,
    estimatedAppSizeBytes: 312 * MB,
    estimatedCacheNote: 'System app · Open Storage Settings to clear cache',
    accentHex: '#EF4444'
  },
  {
    packageName: 'com.android.chrome',
    appName: 'Google Chrome',
    versionName: '130.0.6723.102',
    isSystemApp: true,
    estimatedAppSizeBytes: 428 * MB,
    estimatedCacheNote: 'Browser cache managed inside Chrome or App Storage',
    accentHex: '#38BDF8'
  },
  {
    packageName: 'org.telegram.messenger',
    appName: 'Telegram',
    versionName: '11.4.2',
    isSystemApp: false,
    estimatedAppSizeBytes: 142 * MB,
    estimatedCacheNote: 'Manage cache via Android App Storage Settings',
    accentHex: '#0EA5E9'
  },
  {
    packageName: 'com.spotify.music',
    appName: 'Spotify',
    versionName: '8.9.94.470',
    isSystemApp: false,
    estimatedAppSizeBytes: 215 * MB,
    estimatedCacheNote: 'Offline tracks protected; clear cache in App Storage',
    accentHex: '#22C55E'
  },
  {
    packageName: 'com.miui.gallery',
    appName: 'MIUI Gallery',
    versionName: '3.6.2.10',
    isSystemApp: true,
    estimatedAppSizeBytes: 196 * MB,
    estimatedCacheNote: 'Protected MIUI system gallery',
    accentHex: '#F59E0B'
  }
];

export const SCENARIO_LABELS: Record<DeviceScenarioId, { label: string; description: string }> = {
  default_redmi: {
    label: 'Redmi Note 9 Pro Max (Default)',
    description: '128 GB internal storage, Android 12 (API 31), Storage permission granted.'
  },
  permission_denied: {
    label: 'Storage Permission Denied',
    description: 'Verifies MediaStore permission rationale banner & graceful empty scan fallback.'
  },
  low_storage: {
    label: 'Low Storage (<5% Free)',
    description: 'Simulates 122.8 GB used / 128 GB total with elevated memory pressure.'
  },
  empty_storage: {
    label: 'Clean / Empty Scan State',
    description: 'Zero eligible junk, zero duplicates, zero large files.'
  },
  miui_missing_intent: {
    label: 'MIUI Missing Cache Activity',
    description: 'Simulates OEM ROM stripping ACTION_CLEAR_APP_CACHE and falling back cleanly.'
  }
};
