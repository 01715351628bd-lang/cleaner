/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { Download, FolderSearch, Info, RotateCcw } from 'lucide-react';
import { ArchitectureView } from './components/ArchitectureView';
import { KotlinSourceExplorer } from './components/KotlinSourceExplorer';
import { MobilePrototype } from './components/MobilePrototype';
import { QaAndBuildView } from './components/QaAndBuildView';
import { ANDROID_PROJECT_FILES } from './data/androidFiles';
import {
  BASE_REDMI_TELEMETRY,
  INITIAL_EMPTY_FOLDERS,
  INITIAL_INSTALLED_APPS,
  INITIAL_SCANNABLE_FILES,
  SCENARIO_LABELS
} from './data/initialDeviceData';
import {
  CleaningHistoryEntry,
  CleaningReport,
  DeviceScenarioId,
  DeviceTelemetry,
  EmptyFolder,
  InstalledApp,
  LanguageCode,
  MobileTab,
  ScannableFile,
  WorkbenchView
} from './types/cleaner';
import { formatBytes, playFeedbackTone, triggerHaptic } from './utils/feedback';
import { buildZipBlob } from './utils/zipBuilder';

const HISTORY_STORAGE_KEY = 'pcr_cleaning_history_v1';

interface DirectoryHandleLike {
  name: string;
  entries: () => AsyncIterable<[string, FileSystemHandleLike]>;
}

interface FileSystemHandleLike {
  kind: 'file' | 'directory';
  name: string;
  getFile?: () => Promise<File>;
  entries?: () => AsyncIterable<[string, FileSystemHandleLike]>;
}

export default function App() {
  const [workbenchView, setWorkbenchView] = useState<WorkbenchView>('prototype');
  const [mobileTab, setMobileTab] = useState<MobileTab>('home');

  const [language, setLanguage] = useState<LanguageCode>('en');
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);

  const [scenarioId, setScenarioId] = useState<DeviceScenarioId>('default_redmi');
  const [hasStoragePermission, setHasStoragePermission] = useState<boolean>(true);
  const [clearAppCacheSupported, setClearAppCacheSupported] = useState<boolean>(true);
  const [telemetry, setTelemetry] = useState<DeviceTelemetry>(BASE_REDMI_TELEMETRY);
  const [files, setFiles] = useState<ScannableFile[]>(INITIAL_SCANNABLE_FILES);
  const [emptyFolders, setEmptyFolders] = useState<EmptyFolder[]>(INITIAL_EMPTY_FOLDERS);
  const [installedApps, setInstalledApps] = useState<InstalledApp[]>(INITIAL_INSTALLED_APPS);

  const [history, setHistory] = useState<CleaningHistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CleaningHistoryEntry[]) : [];
    } catch {
      return [];
    }
  });

  const [isScanning, setIsScanning] = useState(false);
  const [scanProgressLabel, setScanProgressLabel] = useState('Scanning accessible storage...');
  const [scanInterrupted, setScanInterrupted] = useState(false);
  const scanTimerRef = useRef<number | null>(null);

  // Real browser File System Access API local folder scan state
  const [localScanStatus, setLocalScanStatus] = useState<string>('');
  const [localScanStats, setLocalScanStats] = useState<{
    folderName: string;
    totalFiles: number;
    totalBytes: number;
    duplicateGroups: number;
    emptyFolders: number;
  } | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota issues
    }
  }, [history]);

  const handleFeedback = (kind: 'tap' | 'success' = 'tap') => {
    triggerHaptic(hapticsEnabled, kind === 'success' ? [15, 30, 20] : 10);
    playFeedbackTone(soundEnabled, kind);
  };

  const applyScenario = (id: DeviceScenarioId) => {
    handleFeedback('tap');
    setScenarioId(id);
    setScanInterrupted(false);

    if (id === 'default_redmi') {
      setHasStoragePermission(true);
      setClearAppCacheSupported(true);
      setTelemetry(BASE_REDMI_TELEMETRY);
      setFiles(INITIAL_SCANNABLE_FILES);
      setEmptyFolders(INITIAL_EMPTY_FOLDERS);
      setInstalledApps(INITIAL_INSTALLED_APPS);
    } else if (id === 'permission_denied') {
      setHasStoragePermission(false);
      setClearAppCacheSupported(true);
      setTelemetry(BASE_REDMI_TELEMETRY);
      setFiles(INITIAL_SCANNABLE_FILES.filter((f) => !f.requiresMediaStorePrompt && !f.sha256));
      setEmptyFolders(INITIAL_EMPTY_FOLDERS);
    } else if (id === 'low_storage') {
      const GB = 1024 * 1024 * 1024;
      setHasStoragePermission(true);
      setClearAppCacheSupported(true);
      setTelemetry({
        ...BASE_REDMI_TELEMETRY,
        storageSystemUsedBytes: 119.5 * GB,
        ramUsedBytes: 5.2 * GB,
        batteryPercent: 18,
        batteryTempC: 37.8
      });
      setFiles(INITIAL_SCANNABLE_FILES);
      setEmptyFolders(INITIAL_EMPTY_FOLDERS);
    } else if (id === 'empty_storage') {
      setHasStoragePermission(true);
      setClearAppCacheSupported(true);
      setTelemetry(BASE_REDMI_TELEMETRY);
      setFiles([]);
      setEmptyFolders([]);
    } else if (id === 'miui_missing_intent') {
      setHasStoragePermission(true);
      setClearAppCacheSupported(false);
      setTelemetry(BASE_REDMI_TELEMETRY);
      setFiles(INITIAL_SCANNABLE_FILES);
      setEmptyFolders(INITIAL_EMPTY_FOLDERS);
    }
  };

  const handleStartScan = () => {
    if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    setScanInterrupted(false);
    setIsScanning(true);
    setScanProgressLabel('Checking scoped storage permissions & StatFs...');

    const steps = [
      'Analyzing temporary & leftover files...',
      'Grouping candidate files by size & computing SHA-256...',
      'Scanning accessible folders & excluding protected paths...'
    ];

    let stepIdx = 0;
    const advance = () => {
      if (stepIdx < steps.length) {
        setScanProgressLabel(steps[stepIdx]);
        stepIdx++;
        scanTimerRef.current = window.setTimeout(advance, 550);
      } else {
        setIsScanning(false);
      }
    };
    scanTimerRef.current = window.setTimeout(advance, 450);
  };

  const handleCancelScan = () => {
    if (scanTimerRef.current) {
      window.clearTimeout(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    setIsScanning(false);
    setScanInterrupted(true);
  };

  const handleToggleFileSelected = (id: string) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, selected: !f.selected } : f)));
  };

  const handleToggleFolderSelected = (id: string) => {
    setEmptyFolders((prev) =>
      prev.map((ef) => (ef.id === id && !ef.isProtected && !ef.hasHiddenContent ? { ...ef, selected: !ef.selected } : ef))
    );
  };

  const handleExecuteClean = (items: ScannableFile[], categoryLabel: string): CleaningReport => {
    const deletableIds = new Set<string>();
    let actualDeletedCount = 0;
    let actualRecoveredBytes = 0;
    let failedOperations = 0;

    for (const item of items) {
      if (item.willFailDelete || item.isProtected) {
        failedOperations++;
      } else {
        deletableIds.add(item.id);
        actualDeletedCount++;
        actualRecoveredBytes += item.sizeBytes;
      }
    }

    setFiles((prev) => prev.filter((f) => !deletableIds.has(f.id)));

    const now = Date.now();
    const entry: CleaningHistoryEntry = {
      id: `hist-${now}`,
      timestampMs: now,
      filesScanned: files.length,
      filesDeleted: actualDeletedCount,
      actualBytesDeleted: actualRecoveredBytes,
      category: categoryLabel,
      status: failedOperations === 0 ? 'Completed' : 'Completed with Skips'
    };

    setHistory((prev) => [entry, ...prev]);

    return {
      totalScannedFiles: files.length,
      totalEligibleFiles: items.length,
      totalDeletedFiles: actualDeletedCount,
      actualBytesRecovered: actualRecoveredBytes,
      skippedFiles: 0,
      failedOperations,
      systemCacheRequestStatus: 'Not requested',
      category: categoryLabel,
      timestampMs: now
    };
  };

  const handleExecuteEmptyFolderClean = (folders: EmptyFolder[]): CleaningReport => {
    const eligible = folders.filter((f) => !f.isProtected && !f.hasHiddenContent);
    const removeIds = new Set(eligible.map((f) => f.id));
    setEmptyFolders((prev) => prev.filter((ef) => !removeIds.has(ef.id)));

    const now = Date.now();
    const entry: CleaningHistoryEntry = {
      id: `hist-${now}`,
      timestampMs: now,
      filesScanned: emptyFolders.length,
      filesDeleted: eligible.length,
      actualBytesDeleted: 0,
      category: 'Empty Folder Removal',
      status: 'Completed'
    };
    setHistory((prev) => [entry, ...prev]);

    return {
      totalScannedFiles: emptyFolders.length,
      totalEligibleFiles: folders.length,
      totalDeletedFiles: eligible.length,
      actualBytesRecovered: 0,
      skippedFiles: folders.length - eligible.length,
      failedOperations: 0,
      systemCacheRequestStatus: 'Not requested',
      category: 'Empty Folder Removal',
      timestampMs: now
    };
  };

  const handleSystemCacheDialogResult = (reclaimBytes: number, approved: boolean) => {
    if (!approved || reclaimBytes <= 0) return;
    setTelemetry((prev) => ({
      ...prev,
      storageSystemUsedBytes: Math.max(0, prev.storageSystemUsedBytes - reclaimBytes)
    }));
    const now = Date.now();
    setHistory((prev) => [
      {
        id: `hist-${now}`,
        timestampMs: now,
        filesScanned: files.length,
        filesDeleted: 0,
        actualBytesDeleted: reclaimBytes,
        category: 'System Cache Dialog',
        status: 'Completed'
      },
      ...prev
    ]);
  };

  const handleUninstallApp = (pkg: string) => {
    setInstalledApps((prev) => prev.filter((a) => a.packageName !== pkg));
  };

  const handleExportZip = () => {
    handleFeedback('success');
    const entries = ANDROID_PROJECT_FILES.map((file) => ({
      path: `PhoneCacheRemover-Android/${file.path}`,
      content: file.content
    }));
    const blob = buildZipBlob(entries);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'PhoneCacheRemover-Android.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleBrowserFolderScan = async () => {
    const picker = (window as unknown as { showDirectoryPicker?: () => Promise<DirectoryHandleLike> })
      .showDirectoryPicker;
    if (!picker) {
      setLocalScanStatus(
        'Browser File System Access API is unavailable in this browser/iframe. Use Chrome/Edge desktop or inspect the Android Kotlin SAF implementation.'
      );
      return;
    }

    try {
      const dirHandle = await picker();
      setLocalScanStatus(`Scanning "${dirHandle.name}" with Web Crypto SHA-256 (read-only)...`);
      let totalFiles = 0;
      let totalBytes = 0;
      let emptyCount = 0;
      const sizeBuckets = new Map<number, File[]>();

      const walk = async (dir: DirectoryHandleLike) => {
        let childCount = 0;
        for await (const [name, handle] of dir.entries()) {
          childCount++;
          if (name.startsWith('.')) continue;
          if (handle.kind === 'directory' && handle.entries) {
            await walk({ name, entries: handle.entries.bind(handle) });
          } else if (handle.kind === 'file' && handle.getFile) {
            const file = await handle.getFile();
            totalFiles++;
            totalBytes += file.size;
            if (file.size > 0 && file.size < 25 * 1024 * 1024) {
              const bucket = sizeBuckets.get(file.size) ?? [];
              bucket.push(file);
              sizeBuckets.set(file.size, bucket);
            }
          }
        }
        if (childCount === 0) emptyCount++;
      };

      await walk(dirHandle);

      let duplicateGroups = 0;
      for (const bucket of sizeBuckets.values()) {
        if (bucket.length < 2) continue;
        const hashes = new Map<string, number>();
        for (const f of bucket) {
          const buf = await f.arrayBuffer();
          const digest = await crypto.subtle.digest('SHA-256', buf);
          const hex = Array.from(new Uint8Array(digest))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');
          hashes.set(hex, (hashes.get(hex) ?? 0) + 1);
        }
        for (const count of hashes.values()) {
          if (count > 1) duplicateGroups++;
        }
      }

      setLocalScanStats({
        folderName: dirHandle.name,
        totalFiles,
        totalBytes,
        duplicateGroups,
        emptyFolders: emptyCount
      });
      setLocalScanStatus('Read-only browser folder scan completed.');
    } catch {
      setLocalScanStatus('Folder picker cancelled or blocked by browser permissions.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0B0F17]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setWorkbenchView('prototype');
            }}
            className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap shrink-0"
          >
            Phone Cache Remover
          </a>

          <nav aria-label="Primary workbench views" className="flex items-center gap-4 sm:gap-6 overflow-x-auto">
            {(
              [
                { id: 'prototype', label: 'Prototype' },
                { id: 'source', label: 'Kotlin Source' },
                { id: 'architecture', label: 'Architecture' },
                { id: 'qa', label: 'QA & Build' }
              ] as const
            ).map((item) => {
              const active = workbenchView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setWorkbenchView(item.id)}
                  className={`py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleExportZip}
            className="hidden sm:inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            Export Android Project
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {workbenchView === 'prototype' && (
          <div className="grid grid-cols-1 lg:grid-cols-[410px_minmax(0,1fr)] gap-8 items-start">
            {/* Left Column: Interactive Android Material 3 Mobile App Prototype */}
            <div className="w-full max-w-[410px] mx-auto lg:mx-0">
              <MobilePrototype
                language={language}
                darkMode={darkMode}
                hapticsEnabled={hapticsEnabled}
                soundEnabled={soundEnabled}
                hasStoragePermission={hasStoragePermission}
                clearAppCacheSupported={clearAppCacheSupported}
                telemetry={telemetry}
                files={files}
                emptyFolders={emptyFolders}
                installedApps={installedApps}
                history={history}
                isScanning={isScanning}
                scanProgressLabel={scanProgressLabel}
                scanInterrupted={scanInterrupted}
                activeTab={mobileTab}
                onTabChange={setMobileTab}
                onLanguageChange={setLanguage}
                onDarkModeChange={setDarkMode}
                onHapticsChange={setHapticsEnabled}
                onSoundChange={setSoundEnabled}
                onGrantPermission={() => applyScenario('default_redmi')}
                onStartScan={handleStartScan}
                onCancelScan={handleCancelScan}
                onToggleFileSelected={handleToggleFileSelected}
                onToggleFolderSelected={handleToggleFolderSelected}
                onExecuteClean={handleExecuteClean}
                onExecuteEmptyFolderClean={handleExecuteEmptyFolderClean}
                onInvokeSystemCacheDialog={handleSystemCacheDialogResult}
                onUninstallApp={handleUninstallApp}
                onClearHistory={() => setHistory([])}
                onFeedback={handleFeedback}
              />
            </div>

            {/* Right Column: Honest Environment Notice + Scenario Controls + Real Browser Folder Sandbox */}
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-2">
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 text-sky-500 mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <h1 className="text-base font-bold">
                      Interactive Material 3 UI Prototype & Complete Android 12 Kotlin Codebase
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Web browsers cannot access Android internal storage, <span className="font-mono text-xs">/data</span>, <span className="font-mono text-xs">MediaStore</span>, or <span className="font-mono text-xs">StorageManager</span> system caches. The device preview on the left demonstrates the full 5-tab Material 3 workflow in sandboxed simulation, while the complete native Kotlin Android Studio project (<span className="font-mono text-xs">com.smartcleaner.phonecache</span>) is available under <strong>Kotlin Source</strong> and via <strong>Export Android Project</strong>.
                    </p>
                  </div>
                </div>
              </div>

              {/* QA Scenario Switcher */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-semibold">Device & Permission Test Scenarios</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Switch edge-case states live to verify Module 16 requirements in the UI prototype
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyScenario('default_redmi')}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset State
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(Object.keys(SCENARIO_LABELS) as DeviceScenarioId[]).map((id) => {
                    const active = scenarioId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => applyScenario(id)}
                        className={`text-left p-3.5 rounded-xl border transition-colors ${
                          active
                            ? 'border-sky-500 bg-sky-500/10'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <p className="text-xs font-semibold">{SCENARIO_LABELS[id].label}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                          {SCENARIO_LABELS[id].description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Real Local Folder Read-Only SHA-256 Scanner */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold">Real Browser Folder Sandbox Scan (Read-Only)</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Uses Web Crypto <span className="font-mono">SHA-256</span> & File System Access API on a folder you choose (never deletes files).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleBrowserFolderScan}
                    className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <FolderSearch className="w-4 h-4 text-sky-500" />
                    Inspect Local Folder
                  </button>
                </div>

                {localScanStatus && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{localScanStatus}</p>
                )}

                {localScanStats && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs tabular-nums">
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900">
                      <p className="text-slate-500 dark:text-slate-400">Folder</p>
                      <p className="font-semibold truncate mt-0.5">{localScanStats.folderName}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900">
                      <p className="text-slate-500 dark:text-slate-400">Files / Size</p>
                      <p className="font-semibold mt-0.5">
                        {localScanStats.totalFiles} · {formatBytes(localScanStats.totalBytes)}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900">
                      <p className="text-slate-500 dark:text-slate-400">SHA-256 Dup Groups</p>
                      <p className="font-semibold mt-0.5">{localScanStats.duplicateGroups}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900">
                      <p className="text-slate-500 dark:text-slate-400">Empty Folders</p>
                      <p className="font-semibold mt-0.5">{localScanStats.emptyFolders}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile-only Export CTA */}
              <button
                type="button"
                onClick={handleExportZip}
                className="sm:hidden w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-4 rounded-xl bg-sky-500 text-white text-xs font-semibold"
              >
                <Download className="w-4 h-4" />
                Export Android Project (.zip)
              </button>
            </div>
          </div>
        )}

        {workbenchView === 'source' && <KotlinSourceExplorer onExportZip={handleExportZip} />}

        {workbenchView === 'architecture' && <ArchitectureView />}

        {workbenchView === 'qa' && (
          <QaAndBuildView
            onApplyScenarioInPrototype={(id) => {
              applyScenario(id);
              setWorkbenchView('prototype');
              if (id === 'miui_missing_intent') setMobileTab('cleaner');
              else setMobileTab('home');
            }}
          />
        )}
      </main>
    </div>
  );
}
