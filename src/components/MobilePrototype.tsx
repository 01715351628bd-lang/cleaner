import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  AppWindow,
  CheckCircle2,
  ChevronRight,
  HardDrive,
  Home,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
  XCircle
} from 'lucide-react';
import { TRANSLATIONS } from '../data/translations';
import {
  CacheClearResult,
  CleaningHistoryEntry,
  DeviceTelemetry,
  InstalledApp,
  LanguageCode,
  MobileTab,
  OwnCacheFile
} from '../types/cleaner';
import { formatBytes, formatTimestamp } from '../utils/feedback';

interface MobilePrototypeProps {
  language: LanguageCode;
  darkMode: boolean;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  telemetry: DeviceTelemetry;
  ownCacheFiles: OwnCacheFile[];
  isClearingCache: boolean;
  lastClearResult: CacheClearResult | null;
  installedApps: InstalledApp[];
  history: CleaningHistoryEntry[];
  activeTab: MobileTab;
  onTabChange: (tab: MobileTab) => void;
  onLanguageChange: (lang: LanguageCode) => void;
  onDarkModeChange: (dark: boolean) => void;
  onHapticsChange: (enabled: boolean) => void;
  onSoundChange: (enabled: boolean) => void;
  onRefreshTelemetry: () => void;
  onClearOwnCache: () => void;
  onClearHistory: () => void;
  onFeedback: (kind?: 'tap' | 'success') => void;
}

export const MobilePrototype: React.FC<MobilePrototypeProps> = ({
  language,
  darkMode,
  hapticsEnabled,
  soundEnabled,
  telemetry,
  ownCacheFiles,
  isClearingCache,
  lastClearResult,
  installedApps,
  history,
  activeTab,
  onTabChange,
  onLanguageChange,
  onDarkModeChange,
  onHapticsChange,
  onSoundChange,
  onRefreshTelemetry,
  onClearOwnCache,
  onClearHistory,
  onFeedback
}) => {
  const t = TRANSLATIONS[language];

  const [appSearch, setAppSearch] = useState('');
  const [settingsNotice, setSettingsNotice] = useState<string>('');
  const [appSheet, setAppSheet] = useState<{ app: InstalledApp; action: 'info' | 'storage' } | null>(null);
  const [systemStorageSheet, setSystemStorageSheet] = useState(false);

  const ownCacheBytes = useMemo(
    () => ownCacheFiles.reduce((sum, f) => sum + f.sizeBytes, 0),
    [ownCacheFiles]
  );

  const storageAvailableBytes = Math.max(0, telemetry.storageTotalBytes - telemetry.storageUsedBytes);
  const storageUsedRatio =
    telemetry.storageTotalBytes > 0 ? telemetry.storageUsedBytes / telemetry.storageTotalBytes : 0;

  const filteredApps = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    if (!q) return installedApps;
    return installedApps.filter(
      (a) => a.appName.toLowerCase().includes(q) || a.packageName.toLowerCase().includes(q)
    );
  }, [installedApps, appSearch]);

  const latestHistory = history[0] ?? null;

  // Circular gauge SVG geometry
  const ringRadius = 70;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const arcFraction = 0.75; // 270 deg sweep
  const arcTotal = ringCircumference * arcFraction;
  const arcFilled = arcTotal * Math.min(1, Math.max(0, storageUsedRatio));

  return (
    <div
      className="relative flex flex-col w-full rounded-[28px] border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D131F] text-slate-900 dark:text-slate-100 overflow-hidden shadow-xl"
      style={{ height: '740px', maxHeight: '84vh' }}
    >
      {/* Compact Mobile Top Bar */}
      <div className="flex items-center justify-between px-4 h-14 shrink-0 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#111827]/95 backdrop-blur-md">
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{t.appName}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {telemetry.model} · Android {telemetry.androidVersion}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onFeedback('tap');
            onLanguageChange(language === 'en' ? 'bn' : 'en');
          }}
          className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
        >
          {language === 'en' ? 'বাংলা' : 'EN'}
        </button>
      </div>

      {/* Scrollable Viewport Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
        {activeTab === 'home' && (
          <>
            {/* Internal Storage Card (Total & Available Storage) */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 flex flex-col items-center">
              <div className="w-full flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {t.appEdition}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onFeedback('tap');
                    onRefreshTelemetry();
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline"
                >
                  <RefreshCw className="w-3 h-3" />
                  {t.refresh}
                </button>
              </div>

              <div className="relative w-40 h-40 flex items-center justify-center">
                <svg viewBox="0 0 180 180" className="w-full h-full rotate-[135deg]">
                  <circle
                    cx="90"
                    cy="90"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="13"
                    strokeLinecap="round"
                    strokeDasharray={`${arcTotal} ${ringCircumference}`}
                    className="text-slate-200 dark:text-slate-800"
                  />
                  <circle
                    cx="90"
                    cy="90"
                    r={ringRadius}
                    fill="none"
                    stroke="url(#storageGrad)"
                    strokeWidth="13"
                    strokeLinecap="round"
                    strokeDasharray={`${arcFilled} ${ringCircumference}`}
                    className="transition-all duration-700 ease-out"
                  />
                  <defs>
                    <linearGradient id="storageGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#0EA5E9" />
                      <stop offset="100%" stopColor="#10B981" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-bold tabular-nums tracking-tight">
                    {Math.round(storageUsedRatio * 100)}%
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    {formatBytes(telemetry.storageUsedBytes)} {t.usedOf} {formatBytes(telemetry.storageTotalBytes)}
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                    {formatBytes(storageAvailableBytes)} {t.freeSpace}
                  </span>
                </div>
              </div>

              <div className="w-full grid grid-cols-2 gap-2.5 mt-2">
                <div className="rounded-xl bg-slate-100 dark:bg-slate-900/70 p-2.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.totalStorage}</p>
                  <p className="text-sm font-bold tabular-nums mt-0.5">
                    {formatBytes(telemetry.storageTotalBytes)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-100 dark:bg-slate-900/70 p-2.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.availableStorage}</p>
                  <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                    {formatBytes(storageAvailableBytes)}
                  </p>
                </div>
              </div>
            </div>

            {/* This App's Cache Size + Clear App Cache Button */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">{t.ownCacheTitle}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {ownCacheFiles.length} {t.cacheFilesCount}
                  </p>
                </div>
                <span className="text-xl font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                  {formatBytes(ownCacheBytes)}
                </span>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {t.ownCacheSubtitle}
              </p>

              <button
                type="button"
                disabled={isClearingCache}
                onClick={() => {
                  onFeedback('tap');
                  onClearOwnCache();
                }}
                className="w-full min-h-[46px] px-4 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                <Sparkles className="w-4 h-4" />
                {isClearingCache ? t.clearingAppCache : t.clearAppCache}
              </button>
            </div>

            {/* Status Banner + Before/After Storage Details */}
            {lastClearResult && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 space-y-2">
                <div className="flex items-center gap-2">
                  {lastClearResult.status === 'success' && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  )}
                  {lastClearResult.status === 'partial_success' && (
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                  )}
                  {lastClearResult.status === 'failure' && (
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                  {lastClearResult.status === 'nothing_to_clear' && (
                    <CheckCircle2 className="w-4 h-4 text-sky-500 shrink-0" />
                  )}
                  <p className="text-xs font-bold">
                    {lastClearResult.status === 'success' && t.statusSuccessTitle}
                    {lastClearResult.status === 'partial_success' && t.statusPartialTitle}
                    {lastClearResult.status === 'failure' && t.statusFailureTitle}
                    {lastClearResult.status === 'nothing_to_clear' && t.statusEmptyTitle}
                  </p>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  {lastClearResult.status === 'success' &&
                    `Removed ${formatBytes(lastClearResult.actualBytesCleared)} (${lastClearResult.filesDeleted} file(s)) from this app's cache.`}
                  {lastClearResult.status === 'partial_success' &&
                    `Removed ${formatBytes(lastClearResult.actualBytesCleared)} (${lastClearResult.filesDeleted} file(s)); ${lastClearResult.failedFiles} locked file(s) skipped.`}
                  {lastClearResult.status === 'failure' &&
                    `Failed to remove ${lastClearResult.failedFiles} locked cache file(s). Actual cleared: 0 B.`}
                  {lastClearResult.status === 'nothing_to_clear' &&
                    "This app's cache is already 0 B."}
                </p>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  <p className="font-semibold text-slate-700 dark:text-slate-200">{t.beforeAfterTitle}</p>
                  <p>
                    {t.appCacheLabel}: {formatBytes(lastClearResult.preCacheBytes)} →{' '}
                    {formatBytes(lastClearResult.postCacheBytes)}
                  </p>
                  <p>
                    {t.availableStorageLabel}: {formatBytes(lastClearResult.preAvailableStorageBytes)} →{' '}
                    {formatBytes(lastClearResult.postAvailableStorageBytes)}
                  </p>
                </div>
              </div>
            )}

            {/* Other Apps Cache Management Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold">{t.otherAppsTitle}</p>
                <HardDrive className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {t.otherAppsExplain}
              </p>
              {settingsNotice && (
                <p className="text-[11px] text-sky-600 dark:text-sky-400">{settingsNotice}</p>
              )}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onFeedback('tap');
                    onTabChange('apps');
                  }}
                  className="min-h-[40px] px-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[11px] font-semibold"
                >
                  {t.manageInstalledApps}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onFeedback('tap');
                    setSystemStorageSheet(true);
                  }}
                  className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {t.openAndroidStorage}
                </button>
              </div>
            </div>

            {/* Last Cleaning Result */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 space-y-1">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t.lastCleaningResult}</p>
              {latestHistory ? (
                <>
                  <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatBytes(latestHistory.actualBytesDeleted)} · {latestHistory.filesDeleted}/
                    {latestHistory.filesScanned} · {latestHistory.status}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {formatTimestamp(latestHistory.timestampMs, language)} · {latestHistory.category}
                  </p>
                </>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.neverCleaned}</p>
              )}
            </div>

            {/* Cleaning History Preview on Dashboard */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold">
                  {t.cleaningHistory} ({history.length})
                </p>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onFeedback('tap');
                      onTabChange('settings');
                    }}
                    className="text-[11px] font-medium text-sky-600 dark:text-sky-400"
                  >
                    {t.viewInSettings}
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.neverCleaned}</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {history.slice(0, 3).map((entry) => (
                    <div key={entry.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-medium truncate">
                          {entry.category} · {entry.status}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {formatTimestamp(entry.timestampMs, language)}
                        </p>
                      </div>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                        {formatBytes(entry.actualBytesDeleted)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'apps' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/70 p-3.5 space-y-1">
              <p className="text-xs font-semibold">{t.otherAppsTitle}</p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.otherAppsExplain}
              </p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                placeholder={t.searchApps}
                className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="space-y-2.5">
              {filteredApps.map((app) => (
                <div
                  key={app.packageName}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0"
                      style={{ backgroundColor: app.accentHex }}
                    >
                      {app.appName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{app.appName}</p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {app.packageName} · v{app.versionName} ·{' '}
                        {app.isSystemApp ? t.systemAppBadge : t.userAppBadge}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onFeedback('tap');
                        setAppSheet({ app, action: 'storage' });
                      }}
                      className="min-h-[38px] px-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold"
                    >
                      {t.storageSettings}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onFeedback('tap');
                        setAppSheet({ app, action: 'info' });
                      }}
                      className="min-h-[38px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {t.appInfo}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">{t.languageLabel}</span>
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      onFeedback('tap');
                      onLanguageChange('en');
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                      language === 'en' ? 'bg-white dark:bg-slate-900 shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onFeedback('tap');
                      onLanguageChange('bn');
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                      language === 'bn' ? 'bg-white dark:bg-slate-900 shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    বাংলা
                  </button>
                </div>
              </div>

              <label className="flex items-center justify-between min-h-[36px] cursor-pointer">
                <span className="text-xs font-medium">{t.darkModeLabel}</span>
                <input
                  type="checkbox"
                  checked={darkMode}
                  onChange={(e) => {
                    onFeedback('tap');
                    onDarkModeChange(e.target.checked);
                  }}
                  className="w-4 h-4 accent-sky-500"
                />
              </label>

              <label className="flex items-center justify-between min-h-[36px] cursor-pointer">
                <span className="text-xs font-medium">{t.hapticsLabel}</span>
                <input
                  type="checkbox"
                  checked={hapticsEnabled}
                  onChange={(e) => onHapticsChange(e.target.checked)}
                  className="w-4 h-4 accent-sky-500"
                />
              </label>

              <label className="flex items-center justify-between min-h-[36px] cursor-pointer">
                <span className="text-xs font-medium">{t.soundLabel}</span>
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) => onSoundChange(e.target.checked)}
                  className="w-4 h-4 accent-sky-500"
                />
              </label>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 space-y-1.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <p className="text-xs font-semibold">{t.privacyTitle}</p>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{t.privacyBody}</p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold">
                  {t.cleaningHistory} ({history.length})
                </p>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onFeedback('tap');
                      onClearHistory();
                    }}
                    className="text-xs text-rose-500 font-medium"
                  >
                    {t.clearHistory}
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 text-xs text-slate-500 dark:text-slate-400">
                  {t.neverCleaned}
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] overflow-hidden">
                  {history.map((entry) => (
                    <div key={entry.id} className="px-3.5 py-2.5 space-y-0.5">
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span>
                          {entry.category} · {entry.status}
                        </span>
                        <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {formatBytes(entry.actualBytesDeleted)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatTimestamp(entry.timestampMs, language)} · {entry.filesDeleted}/{entry.filesScanned} file(s)
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom 3-Tab Navigation Bar */}
      <nav
        aria-label="Mobile app navigation"
        className="grid grid-cols-3 h-16 shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md"
      >
        {(
          [
            { id: 'home', label: t.navHome, icon: Home },
            { id: 'apps', label: t.navApps, icon: AppWindow },
            { id: 'settings', label: t.navSettings, icon: Settings }
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onFeedback('tap');
                onTabChange(id);
              }}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                active
                  ? 'text-sky-500'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium truncate max-w-[90px]">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Android System Storage Settings Sheet */}
      {systemStorageSheet && (
        <div className="absolute inset-0 z-40 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full rounded-2xl bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <p className="text-[11px] font-mono text-sky-500">
              StorageManager.ACTION_MANAGE_STORAGE / INTERNAL_STORAGE_SETTINGS
            </p>
            <h4 className="text-sm font-semibold">{t.openAndroidStorage}</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Android opens its built-in Storage screen so you can review and clear other apps&apos; caches safely. Returning does not claim other apps were silently cleaned.
            </p>
            <button
              type="button"
              onClick={() => {
                setSystemStorageSheet(false);
                setSettingsNotice(t.openedSettingsNotice);
              }}
              className="w-full min-h-[42px] rounded-xl bg-sky-500 text-white text-xs font-semibold"
            >
              {t.done}
            </button>
          </div>
        </div>
      )}

      {/* App Info / Storage Settings Shortcut Sheet */}
      {appSheet && (
        <div className="absolute inset-0 z-40 bg-black/65 backdrop-blur-xs flex items-end p-3">
          <div className="w-full rounded-2xl bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">{appSheet.app.appName}</p>
              <button
                type="button"
                onClick={() => setAppSheet(null)}
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{appSheet.app.packageName}</p>
            <div className="rounded-xl bg-slate-100 dark:bg-slate-900/80 p-3 text-xs space-y-1">
              <p className="font-medium">
                {appSheet.action === 'storage'
                  ? 'android.settings.APPLICATION_STORAGE_SETTINGS'
                  : 'Settings.ACTION_APPLICATION_DETAILS_SETTINGS'}
              </p>
              <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                {appSheet.action === 'storage'
                  ? `Opens Android's Storage & cache screen for ${appSheet.app.appName} so you can tap Clear Cache directly in the OS.`
                  : `Opens Android's App Info screen for ${appSheet.app.appName} (v${appSheet.app.versionName}).`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAppSheet(null);
                setSettingsNotice(t.openedSettingsNotice);
              }}
              className="w-full min-h-[42px] rounded-xl bg-sky-500 text-white text-xs font-semibold flex items-center justify-center gap-1"
            >
              <span>{t.done}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
