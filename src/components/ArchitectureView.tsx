import React from 'react';
import { Database, HardDrive, Layers, Lock, ShieldCheck, Smartphone } from 'lucide-react';

export const ArchitectureView: React.FC = () => {
  const layers = [
    {
      title: '01. Presentation Layer (Jetpack Compose Material 3)',
      icon: Smartphone,
      summary:
        'Five bottom-navigation screens (Home, Cleaner, Storage, Apps, Settings) driven by immutable StateFlow snapshots from MainViewModel. Supports Bengali (values-bn) and English (values) via AppCompatDelegate.setApplicationLocales.',
      files: 'MainActivity.kt · HomeScreen.kt · CleanerScreen.kt · StorageScreen.kt · AppsScreen.kt · SettingsScreen.kt'
    },
    {
      title: '02. ViewModel & Repository Orchestration (MVVM)',
      icon: Layers,
      summary:
        'MainViewModel manages cancellable Coroutine scan jobs (Job.cancel()), deletion confirmation gates, ActivityResultLaunchers for SAF OpenDocumentTree, System Cache intents, and MediaStore.createDeleteRequest.',
      files: 'MainViewModel.kt · CleanerRepository.kt · StorageModels.kt'
    },
    {
      title: '03. Native Storage & Hardware Engines',
      icon: HardDrive,
      summary:
        'Isolated Android framework engines read StatFs internal blocks, ActivityManager.MemoryInfo RAM, BatteryManager thermal/voltage sensors, StorageManager system cache intents, MediaStore cursors, and streaming 64KB SHA-256 duplicate digests.',
      files: 'DeviceTelemetryEngine.kt · SystemCacheEngine.kt · MediaAndSafScannerEngine.kt · AppManagerEngine.kt'
    },
    {
      title: '04. Local Persistence (Room + DataStore)',
      icon: Database,
      summary:
        'Room persists verified CleaningHistoryEntity records (scanned count, actual deleted files, actual recovered bytes, status). DataStore stores theme, language, haptics, sound preference, and persisted SAF URI.',
      files: 'AppDatabase.kt · CleaningHistoryDao.kt · CleaningHistoryEntity.kt · UserPreferencesRepository.kt'
    }
  ];

  const safetyRules = [
    {
      heading: 'No Root & No Hidden APIs',
      detail:
        'Never invokes su, shell rm, or private reflection APIs. System cache cleanup delegates strictly to StorageManager.ACTION_CLEAR_APP_CACHE (API 31+) and StorageManager.ACTION_MANAGE_STORAGE.'
    },
    {
      heading: 'MIUI / OEM Intent Guardrails',
      detail:
        'SystemCacheEngine checks PackageManager.resolveActivity before launching system cache dialogs. On MIUI ROMs where ACTION_CLEAR_APP_CACHE is stripped, the button degrades gracefully to ACTION_MANAGE_STORAGE and individual App Storage Settings.'
    },
    {
      heading: 'Protected Directories & File Exclusions',
      detail:
        'StorageSafetyRules blocks auto-selection inside /DCIM, /Pictures, /Movies, /Music, /Documents, /Android/data, and /Android/obb. Personal media, .apk, .db/.sqlite databases, and hidden dot-files (.nomedia) are never auto-deleted.'
    },
    {
      heading: 'Honest Byte Accounting',
      detail:
        'Estimated removable space and actual deleted bytes are strictly separated. MediaStore.createDeleteRequest only counts bytes after Activity.RESULT_OK is confirmed by the Android OS.'
    }
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-4">
        <h2 className="text-xl font-bold">Android 12 Rootless Architecture & Safety Specification</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Engineered specifically for Redmi Note 9 Pro Max (Android 12 / API 31, Scoped Storage enforced) with strict separation between UI state, repository orchestration, and OS-verified storage operations.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {layers.map((layer) => {
          const Icon = layer.icon;
          return (
            <div
              key={layer.title}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-2.5"
            >
              <div className="flex items-center gap-2.5">
                <Icon className="w-5 h-5 text-sky-500 shrink-0" />
                <h3 className="text-sm font-semibold">{layer.title}</h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{layer.summary}</p>
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-1">{layer.files}</p>
            </div>
          );
        })}
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-500" />
          <h3 className="text-base font-semibold">Security, Privacy & Scoped Storage Guardrails</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {safetyRules.map((rule) => (
            <div
              key={rule.heading}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                <h4 className="text-sm font-semibold">{rule.heading}</h4>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{rule.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
