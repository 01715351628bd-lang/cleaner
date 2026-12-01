import React from 'react';
import { Database, HardDrive, Layers, Lock, ShieldCheck, Smartphone } from 'lucide-react';

export const ArchitectureView: React.FC = () => {
  const layers = [
    {
      title: '01. Presentation Layer (Jetpack Compose Material 3)',
      icon: Smartphone,
      summary:
        'Three-tab bottom navigation (Dashboard, Other Apps, Settings) driven by immutable StateFlow snapshots from MainViewModel. Supports Bengali (values-bn) and English (values) via AppCompatDelegate.setApplicationLocales.',
      files: 'MainActivity.kt · HomeScreen.kt · AppsScreen.kt · SettingsScreen.kt'
    },
    {
      title: '02. ViewModel & Repository Orchestration (MVVM)',
      icon: Layers,
      summary:
        'MainViewModel coordinates own-app cache inspection, Clear App Cache execution with before/after storage snapshots, and authorized system settings launchers for other installed apps.',
      files: 'MainViewModel.kt · CleanerRepository.kt · StorageModels.kt'
    },
    {
      title: '03. Native Cache-Only & Telemetry Engines',
      icon: HardDrive,
      summary:
        'AppCacheEngine measures and clears ONLY context.cacheDir and context.externalCacheDir with canonical-path checks. DeviceTelemetryEngine reads StatFs, RAM, and BatteryManager; AppManagerEngine opens App Info & Storage Settings.',
      files: 'AppCacheEngine.kt · DeviceTelemetryEngine.kt · SystemCacheEngine.kt · AppManagerEngine.kt'
    },
    {
      title: '04. Preserved Local Persistence (Room + DataStore)',
      icon: Database,
      summary:
        'Preserves existing Room database (phone_cache_remover.db, v1) and DataStore Preferences (user_settings) across v1.1.0 (versionCode = 2) updates so user settings and cleaning history stay intact.',
      files: 'AppDatabase.kt · CleaningHistoryDao.kt · CleaningHistoryEntity.kt · UserPreferencesRepository.kt'
    }
  ];

  const safetyRules = [
    {
      heading: 'Strict App-Cache-Only Scope',
      detail:
        'Clears only files strictly inside context.cacheDir and context.externalCacheDir. Never uses broad recursive deletion on shared storage or touches MediaStore, Downloads, DCIM, Documents, or user media.'
    },
    {
      heading: 'App Data & Database Preservation',
      detail:
        'context.filesDir, databases/, shared_prefs/, and DataStore files are completely untouched so user preferences, login sessions, and Room cleaning history are always preserved.'
    },
    {
      heading: 'Honest Other-App Cache Handling',
      detail:
        'On Android 12+, third-party apps cannot silently clear other apps’ private caches. The app opens Android’s authorized App Info or Storage Settings screen and never claims other apps’ caches were cleared.'
    },
    {
      heading: 'Measurable Before/After Accounting',
      detail:
        'Measures own cache bytes and StatFs available storage before and after clearing, reports exact deleted file byte totals, and displays Success, Partial Success, Failure, or Already Empty states.'
    }
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-4">
        <h2 className="text-xl font-bold">Android 12+ Cache-Only Architecture &amp; Safety Specification</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Engineered for rootless Android 12+ devices (v1.1.0, versionCode 2) with zero storage permissions, strict app-cache isolation, and preserved Room/DataStore user data.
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
          <h3 className="text-base font-semibold">Cache-Only Safety &amp; Platform Guardrails</h3>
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
