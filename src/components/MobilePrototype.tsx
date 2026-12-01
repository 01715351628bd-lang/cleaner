import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  AppWindow,
  BatteryCharging,
  BatteryMedium,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Eye,
  FileText,
  Folder,
  FolderOpen,
  HardDrive,
  Home,
  Image as ImageIcon,
  Layers,
  Music,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Video,
  X
} from 'lucide-react';
import { TRANSLATIONS } from '../data/translations';
import {
  CleaningHistoryEntry,
  CleaningReport,
  DeviceTelemetry,
  DuplicateGroup,
  EmptyFolder,
  FileCategory,
  InstalledApp,
  LanguageCode,
  LargeFileSort,
  MobileTab,
  ScannableFile
} from '../types/cleaner';
import { formatBytes, formatTimestamp } from '../utils/feedback';

interface MobilePrototypeProps {
  language: LanguageCode;
  darkMode: boolean;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  hasStoragePermission: boolean;
  clearAppCacheSupported: boolean;
  telemetry: DeviceTelemetry;
  files: ScannableFile[];
  emptyFolders: EmptyFolder[];
  installedApps: InstalledApp[];
  history: CleaningHistoryEntry[];
  isScanning: boolean;
  scanProgressLabel: string;
  scanInterrupted: boolean;
  activeTab: MobileTab;
  onTabChange: (tab: MobileTab) => void;
  onLanguageChange: (lang: LanguageCode) => void;
  onDarkModeChange: (dark: boolean) => void;
  onHapticsChange: (enabled: boolean) => void;
  onSoundChange: (enabled: boolean) => void;
  onGrantPermission: () => void;
  onStartScan: () => void;
  onCancelScan: () => void;
  onToggleFileSelected: (id: string) => void;
  onToggleFolderSelected: (id: string) => void;
  onExecuteClean: (items: ScannableFile[], categoryLabel: string) => CleaningReport;
  onExecuteEmptyFolderClean: (folders: EmptyFolder[]) => CleaningReport;
  onInvokeSystemCacheDialog: (reclaimBytes: number, approved: boolean) => void;
  onUninstallApp: (pkg: string) => void;
  onClearHistory: () => void;
  onFeedback: (kind?: 'tap' | 'success') => void;
}

export const MobilePrototype: React.FC<MobilePrototypeProps> = ({
  language,
  darkMode,
  hapticsEnabled,
  soundEnabled,
  hasStoragePermission,
  clearAppCacheSupported,
  telemetry,
  files,
  emptyFolders,
  installedApps,
  history,
  isScanning,
  scanProgressLabel,
  scanInterrupted,
  activeTab,
  onTabChange,
  onLanguageChange,
  onDarkModeChange,
  onHapticsChange,
  onSoundChange,
  onGrantPermission,
  onStartScan,
  onCancelScan,
  onToggleFileSelected,
  onToggleFolderSelected,
  onExecuteClean,
  onExecuteEmptyFolderClean,
  onInvokeSystemCacheDialog,
  onUninstallApp,
  onClearHistory,
  onFeedback
}) => {
  const t = TRANSLATIONS[language];

  const [storageSubTab, setStorageSubTab] = useState<'duplicates' | 'large'>('duplicates');
  const [largeFilter, setLargeFilter] = useState<'all' | FileCategory>('all');
  const [largeSort, setLargeSort] = useState<LargeFileSort>('largest');
  const [appSearch, setAppSearch] = useState('');
  const [previewFile, setPreviewFile] = useState<ScannableFile | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    items: ScannableFile[];
    folders: EmptyFolder[];
    categoryLabel: string;
  } | null>(null);
  const [mediaStoreSheet, setMediaStoreSheet] = useState<{
    items: ScannableFile[];
    categoryLabel: string;
  } | null>(null);
  const [systemCacheSheet, setSystemCacheSheet] = useState<'clear_cache' | 'manage_storage' | null>(null);
  const [systemCacheStatus, setSystemCacheStatus] = useState<string>('');
  const [activeReport, setActiveReport] = useState<CleaningReport | null>(null);
  const [appSheet, setAppSheet] = useState<{ app: InstalledApp; action: 'info' | 'storage' | 'uninstall' | 'launch' } | null>(null);

  const junkFiles = useMemo(
    () => files.filter((f) => f.category === 'temp_junk' || f.category === 'old_download' || f.category === 'leftover'),
    [files]
  );

  const duplicateGroups = useMemo<DuplicateGroup[]>(() => {
    if (!hasStoragePermission) return [];
    const byHash = new Map<string, ScannableFile[]>();
    for (const file of files) {
      if (!file.sha256) continue;
      const list = byHash.get(file.sha256) ?? [];
      list.push(file);
      byHash.set(file.sha256, list);
    }
    const groups: DuplicateGroup[] = [];
    for (const [sha256, items] of byHash.entries()) {
      if (items.length > 1) {
        groups.push({
          sha256,
          fileSizeBytes: items[0].sizeBytes,
          category: items[0].category,
          items
        });
      }
    }
    return groups;
  }, [files, hasStoragePermission]);

  const largeFiles = useMemo(() => {
    if (!hasStoragePermission) return [];
    const base = files.filter((f) => f.sizeBytes >= 20 * 1024 * 1024);
    const filtered = largeFilter === 'all' ? base : base.filter((f) => f.category === largeFilter);
    return [...filtered].sort((a, b) => {
      if (largeSort === 'largest') return b.sizeBytes - a.sizeBytes;
      if (largeSort === 'smallest') return a.sizeBytes - b.sizeBytes;
      if (largeSort === 'newest') return b.lastModifiedMs - a.lastModifiedMs;
      return a.lastModifiedMs - b.lastModifiedMs;
    });
  }, [files, hasStoragePermission, largeFilter, largeSort]);

  const userFilesTotalBytes = useMemo(
    () => files.reduce((sum, f) => sum + f.sizeBytes, 0),
    [files]
  );
  const storageUsedBytes = Math.min(telemetry.storageTotalBytes, telemetry.storageSystemUsedBytes + userFilesTotalBytes);
  const storageAvailableBytes = Math.max(0, telemetry.storageTotalBytes - storageUsedBytes);
  const storageUsedRatio = telemetry.storageTotalBytes > 0 ? storageUsedBytes / telemetry.storageTotalBytes : 0;

  const detectedJunkBytes = useMemo(
    () => junkFiles.reduce((sum, f) => sum + f.sizeBytes, 0),
    [junkFiles]
  );
  const selectedJunk = useMemo(() => junkFiles.filter((f) => f.selected), [junkFiles]);
  const selectedDuplicates = useMemo(
    () => duplicateGroups.flatMap((g) => g.items).filter((i) => i.selected),
    [duplicateGroups]
  );
  const accessibleEmptyFolders = useMemo(
    () => emptyFolders.filter((ef) => !ef.isProtected && !ef.hasHiddenContent),
    [emptyFolders]
  );
  const selectedEmptyFolders = useMemo(
    () => accessibleEmptyFolders.filter((ef) => ef.selected),
    [accessibleEmptyFolders]
  );

  const filteredApps = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    if (!q) return installedApps;
    return installedApps.filter(
      (a) => a.appName.toLowerCase().includes(q) || a.packageName.toLowerCase().includes(q)
    );
  }, [installedApps, appSearch]);

  const ramPercent = telemetry.ramTotalBytes > 0 ? Math.round((telemetry.ramUsedBytes / telemetry.ramTotalBytes) * 100) : 0;
  const ramAvailableBytes = Math.max(0, telemetry.ramTotalBytes - telemetry.ramUsedBytes);
  const latestHistory = history[0] ?? null;

  // Circular gauge SVG geometry
  const ringRadius = 74;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const arcFraction = 0.75; // 270 deg sweep
  const arcTotal = ringCircumference * arcFraction;
  const arcFilled = arcTotal * Math.min(1, Math.max(0, storageUsedRatio));

  const requestClean = (items: ScannableFile[], categoryLabel: string) => {
    if (items.length === 0) return;
    onFeedback('tap');
    setPendingConfirm({ items, folders: [], categoryLabel });
  };

  const handleConfirmDeletion = () => {
    if (!pendingConfirm) return;
    const { items, folders, categoryLabel } = pendingConfirm;
    setPendingConfirm(null);

    if (folders.length > 0) {
      const report = onExecuteEmptyFolderClean(folders);
      onFeedback('success');
      setActiveReport(report);
      return;
    }

    const mediaItems = items.filter((i) => i.requiresMediaStorePrompt);
    if (mediaItems.length > 0) {
      // Android 11+ MediaStore.createDeleteRequest requires OS consent sheet
      setMediaStoreSheet({ items, categoryLabel });
      return;
    }

    const report = onExecuteClean(items, categoryLabel);
    onFeedback('success');
    setActiveReport(report);
  };

  const handleMediaStoreDecision = (approved: boolean) => {
    if (!mediaStoreSheet) return;
    const { items, categoryLabel } = mediaStoreSheet;
    setMediaStoreSheet(null);

    if (!approved) {
      onFeedback('tap');
      setActiveReport({
        totalScannedFiles: files.length,
        totalEligibleFiles: items.length,
        totalDeletedFiles: 0,
        actualBytesRecovered: 0,
        skippedFiles: items.length,
        failedOperations: 0,
        systemCacheRequestStatus: 'MediaStore.createDeleteRequest cancelled by user',
        category: categoryLabel,
        timestampMs: Date.now()
      });
      return;
    }

    const report = onExecuteClean(items, categoryLabel);
    onFeedback('success');
    setActiveReport(report);
  };

  const renderCategoryIcon = (category: FileCategory) => {
    switch (category) {
      case 'image':
        return <ImageIcon className="w-4 h-4 text-sky-500 shrink-0" />;
      case 'video':
        return <Video className="w-4 h-4 text-emerald-500 shrink-0" />;
      case 'audio':
        return <Music className="w-4 h-4 text-amber-500 shrink-0" />;
      case 'document':
        return <FileText className="w-4 h-4 text-indigo-500 shrink-0" />;
      default:
        return <Folder className="w-4 h-4 text-slate-400 shrink-0" />;
    }
  };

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
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {activeTab === 'home' && (
          <>
            {!hasStoragePermission && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold">{t.permissionTitle}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {t.permissionBody}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onFeedback('tap');
                    onGrantPermission();
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-xs transition-colors"
                >
                  {t.grantPermission}
                </button>
              </div>
            )}

            {/* Main Circular Storage Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-5 flex flex-col items-center">
              <div className="relative w-44 h-44 flex items-center justify-center">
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
                  <span className="text-3xl font-bold tabular-nums tracking-tight">
                    {Math.round(storageUsedRatio * 100)}%
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    {formatBytes(storageUsedBytes)} {t.usedOf} {formatBytes(telemetry.storageTotalBytes)}
                  </span>
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
                    {formatBytes(storageAvailableBytes)} {t.freeSpace}
                  </span>
                </div>
              </div>

              {isScanning ? (
                <div className="w-full mt-3 space-y-2.5">
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full w-2/3 bg-sky-500 rounded-full animate-pulse" />
                  </div>
                  <p className="text-xs text-center text-slate-500 dark:text-slate-400">{scanProgressLabel}</p>
                  <button
                    type="button"
                    onClick={() => {
                      onFeedback('tap');
                      onCancelScan();
                    }}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    {t.cancelScan}
                  </button>
                </div>
              ) : (
                <div className="w-full mt-3 space-y-2">
                  {scanInterrupted && (
                    <p className="text-xs text-center text-amber-500">{t.scanInterrupted}</p>
                  )}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onFeedback('tap');
                        onStartScan();
                      }}
                      className="min-h-[46px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      {t.scanStorage}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (junkFiles.length > 0) {
                          requestClean(junkFiles, 'One Tap Clean');
                        } else {
                          onFeedback('tap');
                          onTabChange('cleaner');
                        }
                      }}
                      className="min-h-[46px] px-3 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold transition-colors shadow-sm"
                    >
                      {t.oneTapClean}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 3-Metric Scan Summary */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-3">
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{t.detectedJunk}</p>
                <p className="text-sm font-bold tabular-nums mt-1">{formatBytes(detectedJunkBytes)}</p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-3">
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{t.scannableFiles}</p>
                <p className="text-sm font-bold tabular-nums mt-1">
                  {hasStoragePermission ? files.length : junkFiles.length}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-3">
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{t.estimatedRemovable}</p>
                <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
                  {formatBytes(detectedJunkBytes + selectedDuplicates.reduce((s, f) => s + f.sizeBytes, 0))}
                </p>
              </div>
            </div>

            {/* RAM & Battery Monitor Cards */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{t.ramMonitor}</span>
                  <Cpu className="w-3.5 h-3.5 text-sky-500" />
                </div>
                <p className="text-base font-bold tabular-nums">{ramPercent}%</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatBytes(ramAvailableBytes)} / {formatBytes(telemetry.ramTotalBytes)} {t.freeSpace}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{t.batteryMonitor}</span>
                  {telemetry.batteryCharging ? (
                    <BatteryCharging className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <BatteryMedium className="w-3.5 h-3.5 text-emerald-500" />
                  )}
                </div>
                <p className="text-base font-bold tabular-nums">{telemetry.batteryPercent}%</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {telemetry.batterySource} · {telemetry.batteryTempC.toFixed(1)}°C
                </p>
              </div>
            </div>

            {/* Last Cleaning Report */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 space-y-1">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t.lastCleaningReport}</p>
              {latestHistory ? (
                <>
                  <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatBytes(latestHistory.actualBytesDeleted)} · {latestHistory.filesDeleted} {t.filesDeleted}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatTimestamp(latestHistory.timestampMs, language)} · {latestHistory.category}
                  </p>
                </>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.neverCleaned}</p>
              )}
            </div>
          </>
        )}

        {activeTab === 'cleaner' && (
          <>
            {/* Module 3: System Cache Cleaner */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">{t.systemCacheTitle}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {t.systemCacheExplain}
                  </p>
                </div>
                <HardDrive className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
              </div>

              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                API {telemetry.sdkInt} · ACTION_CLEAR_APP_CACHE: {clearAppCacheSupported ? 'Supported' : 'Missing on ROM'}
              </p>

              {systemCacheStatus && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">{systemCacheStatus}</p>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!clearAppCacheSupported}
                  onClick={() => {
                    onFeedback('tap');
                    setSystemCacheSheet('clear_cache');
                  }}
                  className="min-h-[44px] px-3 rounded-xl bg-sky-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold transition-colors"
                >
                  {t.openClearAppCache}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onFeedback('tap');
                    setSystemCacheSheet('manage_storage');
                  }}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  {t.openManageStorage}
                </button>
              </div>
            </div>

            {/* Module 4: Junk File Cleaner */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">
                    {t.junkFilesTitle} ({junkFiles.length})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatBytes(selectedJunk.reduce((s, i) => s + i.sizeBytes, 0))} selected
                  </p>
                </div>
                <button
                  type="button"
                  disabled={selectedJunk.length === 0}
                  onClick={() => requestClean(selectedJunk, 'Junk File Cleaner')}
                  className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {t.cleanSelected} ({selectedJunk.length})
                </button>
              </div>

              {junkFiles.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 text-xs text-slate-500 dark:text-slate-400">
                  No eligible temporary junk files detected. Personal media, APKs, and databases remain untouched.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] overflow-hidden">
                  {junkFiles.map((file) => (
                    <div key={file.id} className="flex items-center gap-3 px-3.5 py-3">
                      <input
                        type="checkbox"
                        checked={file.selected}
                        onChange={() => {
                          onFeedback('tap');
                          onToggleFileSelected(file.id);
                        }}
                        aria-label={`Select ${file.name}`}
                        className="w-4 h-4 accent-sky-500 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium truncate">{file.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                          {file.location} · {formatBytes(file.sizeBytes)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onFeedback('tap');
                          setPreviewFile(file);
                        }}
                        aria-label={`Preview ${file.name}`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Module 7: Empty Folder Scanner */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">
                  {t.emptyFoldersTitle} ({accessibleEmptyFolders.length})
                </h3>
                <button
                  type="button"
                  disabled={selectedEmptyFolders.length === 0}
                  onClick={() => {
                    onFeedback('tap');
                    setPendingConfirm({
                      items: [],
                      folders: selectedEmptyFolders,
                      categoryLabel: 'Empty Folder Removal'
                    });
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl bg-sky-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {t.removeSelected} ({selectedEmptyFolders.length})
                </button>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] overflow-hidden">
                {emptyFolders.map((folder) => {
                  const locked = folder.isProtected || folder.hasHiddenContent;
                  return (
                    <div key={folder.id} className="flex items-center gap-3 px-3.5 py-3">
                      <input
                        type="checkbox"
                        disabled={locked}
                        checked={folder.selected && !locked}
                        onChange={() => {
                          onFeedback('tap');
                          onToggleFolderSelected(folder.id);
                        }}
                        aria-label={`Select folder ${folder.name}`}
                        className="w-4 h-4 accent-sky-500 shrink-0 disabled:opacity-40"
                      />
                      <FolderOpen className="w-4 h-4 text-slate-400 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium truncate">{folder.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {folder.path} {locked ? '· Protected (.nomedia hidden content)' : '· Verified empty'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {activeTab === 'storage' && (
          <>
            {/* Segmented Control: Duplicates vs Large Files */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  onFeedback('tap');
                  setStorageSubTab('duplicates');
                }}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  storageSubTab === 'duplicates'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.duplicatesTab} ({duplicateGroups.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  onFeedback('tap');
                  setStorageSubTab('large');
                }}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  storageSubTab === 'large'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.largeFilesTab} ({largeFiles.length})
              </button>
            </div>

            {!hasStoragePermission ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-5 text-center space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.permissionBody}</p>
                <button
                  type="button"
                  onClick={() => {
                    onFeedback('tap');
                    onGrantPermission();
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-sky-500 text-white text-xs font-semibold"
                >
                  {t.grantPermission}
                </button>
              </div>
            ) : storageSubTab === 'duplicates' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.duplicatesHint}</p>
                  <button
                    type="button"
                    disabled={selectedDuplicates.length === 0}
                    onClick={() => requestClean(selectedDuplicates, 'Duplicate Removal')}
                    className="min-h-[38px] px-3 rounded-xl bg-emerald-600 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    {t.deleteSelected} ({selectedDuplicates.length})
                  </button>
                </div>

                {duplicateGroups.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 text-xs text-slate-500 dark:text-slate-400">
                    No SHA-256 duplicate media or documents found.
                  </div>
                ) : (
                  duplicateGroups.map((group) => (
                    <div
                      key={group.sha256}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] overflow-hidden"
                    >
                      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono">SHA-256: {group.sha256.slice(0, 12)}...</span>
                        <span className="tabular-nums">
                          {formatBytes(group.fileSizeBytes)} · {group.items.length} copies
                        </span>
                      </div>
                      <div className="divide-y divide-slate-200 dark:divide-slate-800">
                        {group.items.map((item, idx) => (
                          <div key={item.id} className="flex items-center gap-3 px-3.5 py-2.5">
                            <input
                              type="checkbox"
                              checked={item.selected}
                              onChange={() => {
                                onFeedback('tap');
                                onToggleFileSelected(item.id);
                              }}
                              aria-label={`Select duplicate ${item.name}`}
                              className="w-4 h-4 accent-sky-500 shrink-0"
                            />
                            {renderCategoryIcon(item.category)}
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-medium truncate">
                                {item.name}{' '}
                                {idx === 0 && (
                                  <span className="text-emerald-600 dark:text-emerald-400 font-normal">
                                    · {t.originalTag}
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {item.location}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setPreviewFile(item)}
                              aria-label={`Preview ${item.name}`}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-500"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {/* Category Filter Row */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {(['all', 'video', 'image', 'audio', 'document', 'other'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        onFeedback('tap');
                        setLargeFilter(cat);
                      }}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        largeFilter === cat
                          ? 'bg-sky-500 text-white'
                          : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {cat === 'all' ? t.allFilter : cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </button>
                  ))}
                </div>

                {/* Sort Bar */}
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Sort:</span>
                  <div className="flex items-center gap-1">
                    {(['largest', 'smallest', 'newest', 'oldest'] as LargeFileSort[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          onFeedback('tap');
                          setLargeSort(s);
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize ${
                          largeSort === s
                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {largeFiles.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 text-xs text-slate-500 dark:text-slate-400">
                    No accessible files over 20 MB in this category.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] overflow-hidden">
                    {largeFiles.map((file) => (
                      <div key={file.id} className="flex items-center gap-3 px-3.5 py-3">
                        {renderCategoryIcon(file.category)}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium truncate">{file.name}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                            {formatBytes(file.sizeBytes)} · {file.location}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewFile(file)}
                          className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                        >
                          Review
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {activeTab === 'apps' && (
          <div className="space-y-3">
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
                        {app.packageName} · v{app.versionName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onFeedback('tap');
                        setAppSheet({ app, action: 'launch' });
                      }}
                      className="min-h-[36px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0"
                    >
                      {t.launch}
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{app.estimatedCacheNote}</p>

                  <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onFeedback('tap');
                        setAppSheet({ app, action: 'info' });
                      }}
                      className="min-h-[36px] px-2.5 rounded-lg text-sky-600 dark:text-sky-400 font-medium hover:bg-sky-500/10"
                    >
                      {t.appInfo}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onFeedback('tap');
                        setAppSheet({ app, action: 'storage' });
                      }}
                      className="min-h-[36px] px-2.5 rounded-lg text-emerald-600 dark:text-emerald-400 font-medium hover:bg-emerald-500/10"
                    >
                      {t.storageSettings}
                    </button>
                    {!app.isSystemApp && (
                      <button
                        type="button"
                        onClick={() => {
                          onFeedback('tap');
                          setAppSheet({ app, action: 'uninstall' });
                        }}
                        className="min-h-[36px] px-2.5 rounded-lg text-rose-500 font-medium hover:bg-rose-500/10 ml-auto"
                      >
                        {t.uninstall}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-4">
            {/* Appearance & Controls */}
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

            {/* Security & Privacy */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-4 space-y-1.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <p className="text-xs font-semibold">{t.privacyTitle}</p>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{t.privacyBody}</p>
            </div>

            {/* Cleaning History */}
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
                        <span>{entry.category}</span>
                        <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {formatBytes(entry.actualBytesDeleted)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatTimestamp(entry.timestampMs, language)} · {entry.filesDeleted}/{entry.filesScanned} files · {entry.status}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom 5-Tab Navigation Bar */}
      <nav
        aria-label="Mobile app navigation"
        className="grid grid-cols-5 h-16 shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md"
      >
        {(
          [
            { id: 'home', label: t.navHome, icon: Home },
            { id: 'cleaner', label: t.navCleaner, icon: Sparkles },
            { id: 'storage', label: t.navStorage, icon: Layers },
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
                active ? 'text-sky-500' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium truncate max-w-[68px]">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* File Preview Overlay */}
      {previewFile && (
        <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-xs flex items-end p-3">
          <div className="w-full rounded-2xl bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{previewFile.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatBytes(previewFile.sizeBytes)} · {previewFile.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-xl bg-slate-100 dark:bg-slate-900/80 p-3 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p>{previewFile.previewSummary}</p>
              {previewFile.sha256 && (
                <p className="font-mono text-[11px] text-slate-500 break-all">SHA-256: {previewFile.sha256}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = previewFile;
                  setPreviewFile(null);
                  requestClean([target], 'Single File Review');
                }}
                className="min-h-[42px] rounded-xl bg-rose-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete File
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog (Module 2, 4, 7) */}
      {pendingConfirm && (
        <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full rounded-2xl bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <h4 className="text-sm font-semibold">{t.confirmDeleteTitle}</h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.confirmDeleteBody}
            </p>
            <div className="rounded-xl bg-slate-100 dark:bg-slate-900/70 p-3 text-xs tabular-nums space-y-1">
              <p>Category: {pendingConfirm.categoryLabel}</p>
              <p>
                Selected items: {pendingConfirm.items.length + pendingConfirm.folders.length}
                {pendingConfirm.items.length > 0 &&
                  ` (${formatBytes(pendingConfirm.items.reduce((s, i) => s + i.sizeBytes, 0))})`}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmDeletion}
                className="min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                {t.confirmDeleteBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MediaStore.createDeleteRequest Android 12 System Prompt Simulation */}
      {mediaStoreSheet && (
        <div className="absolute inset-0 z-40 bg-black/65 backdrop-blur-xs flex items-end p-3">
          <div className="w-full rounded-2xl bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <p className="text-[11px] font-mono text-sky-500">Android System · MediaStore.createDeleteRequest</p>
            <h4 className="text-sm font-semibold">
              Allow Phone Cache Remover to delete {mediaStoreSheet.items.length} media/document item(s)?
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Android 12 requires explicit system confirmation before modifying shared MediaStore items owned by other apps.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleMediaStoreDecision(false)}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                Deny
              </button>
              <button
                type="button"
                onClick={() => handleMediaStoreDecision(true)}
                className="min-h-[44px] rounded-xl bg-sky-500 text-white text-xs font-semibold"
              >
                Allow
              </button>
            </div>
          </div>
        </div>
      )}

      {/* StorageManager System Cache Dialog Simulation */}
      {systemCacheSheet && (
        <div className="absolute inset-0 z-40 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full rounded-2xl bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <p className="text-[11px] font-mono text-sky-500">
              {systemCacheSheet === 'clear_cache'
                ? 'StorageManager.ACTION_CLEAR_APP_CACHE'
                : 'StorageManager.ACTION_MANAGE_STORAGE'}
            </p>
            <h4 className="text-sm font-semibold">
              {systemCacheSheet === 'clear_cache'
                ? 'Clear cached files for all apps?'
                : 'Android System Storage Manager'}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              This OS-managed dialog handles system app caches securely without root. Returning to the app verifies actual StatFs free space delta.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSystemCacheSheet(null);
                  setSystemCacheStatus('System dialog cancelled. Free space unchanged.');
                  onInvokeSystemCacheDialog(0, false);
                }}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const reclaimed = 384 * 1024 * 1024;
                  setSystemCacheSheet(null);
                  setSystemCacheStatus(`System confirmed. Verified ${formatBytes(reclaimed)} free space delta.`);
                  onFeedback('success');
                  onInvokeSystemCacheDialog(reclaimed, true);
                }}
                className="min-h-[44px] rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                Confirm OS Action
              </button>
            </div>
          </div>
        </div>
      )}

      {/* App Manager Shortcut Feedback Sheet */}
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
            {appSheet.action === 'storage' && (
              <div className="rounded-xl bg-slate-100 dark:bg-slate-900/80 p-3 text-xs space-y-1">
                <p className="font-medium">Android App Storage Settings Shortcut</p>
                <p className="text-slate-500 dark:text-slate-400">
                  Launches Settings.ACTION_APPLICATION_DETAILS_SETTINGS / APPLICATION_STORAGE_SETTINGS so you can safely clear this app&apos;s cache via Android OS.
                </p>
                <p className="tabular-nums pt-1">App size: {formatBytes(appSheet.app.estimatedAppSizeBytes)}</p>
              </div>
            )}
            {appSheet.action === 'info' && (
              <div className="rounded-xl bg-slate-100 dark:bg-slate-900/80 p-3 text-xs space-y-1">
                <p>Version: {appSheet.app.versionName}</p>
                <p>Type: {appSheet.app.isSystemApp ? 'System Application' : 'User Application'}</p>
                <p className="text-slate-500 dark:text-slate-400">
                  Intent: Settings.ACTION_APPLICATION_DETAILS_SETTINGS
                </p>
              </div>
            )}
            {appSheet.action === 'launch' && (
              <div className="rounded-xl bg-slate-100 dark:bg-slate-900/80 p-3 text-xs">
                PackageManager.getLaunchIntentForPackage(&quot;{appSheet.app.packageName}&quot;) resolved.
              </div>
            )}
            {appSheet.action === 'uninstall' && (
              <div className="space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Invokes Android Intent.ACTION_DELETE for {appSheet.app.packageName}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onUninstallApp(appSheet.app.packageName);
                    setAppSheet(null);
                  }}
                  className="w-full min-h-[42px] rounded-xl bg-rose-600 text-white text-xs font-semibold"
                >
                  Confirm Uninstall ({appSheet.app.appName})
                </button>
              </div>
            )}
            {appSheet.action !== 'uninstall' && (
              <button
                type="button"
                onClick={() => setAppSheet(null)}
                className="w-full min-h-[42px] rounded-xl bg-sky-500 text-white text-xs font-semibold flex items-center justify-center gap-1"
              >
                <span>Done</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Module 12: Animated Smart Cleaning Report Modal */}
      {activeReport && (
        <div className="absolute inset-0 z-40 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full rounded-2xl bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-500 animate-bounce">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h4 className="text-base font-bold">{t.reportTitle}</h4>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatBytes(activeReport.actualBytesRecovered)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.recovered}</p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 text-xs tabular-nums">
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-500 dark:text-slate-400">{t.scannedCount}</span>
                <span className="font-semibold">{activeReport.totalScannedFiles}</span>
              </div>
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-500 dark:text-slate-400">{t.eligibleCount}</span>
                <span className="font-semibold">{activeReport.totalEligibleFiles}</span>
              </div>
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-500 dark:text-slate-400">{t.filesDeleted}</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {activeReport.totalDeletedFiles}
                </span>
              </div>
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-500 dark:text-slate-400">{t.skippedCount}</span>
                <span className="font-semibold">{activeReport.skippedFiles}</span>
              </div>
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-500 dark:text-slate-400">{t.failedCount}</span>
                <span className="font-semibold text-rose-500">{activeReport.failedOperations}</span>
              </div>
              <div className="flex justify-between gap-3 px-3 py-2">
                <span className="text-slate-500 dark:text-slate-400 shrink-0">{t.systemCacheStatus}</span>
                <span className="font-medium text-right truncate">{activeReport.systemCacheRequestStatus}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveReport(null)}
              className="w-full min-h-[44px] rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold"
            >
              {t.done}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
