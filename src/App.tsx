/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { Download, Info, RotateCcw } from 'lucide-react';
import { ArchitectureView } from './components/ArchitectureView';
import { KotlinSourceExplorer } from './components/KotlinSourceExplorer';
import { MobilePrototype } from './components/MobilePrototype';
import { QaAndBuildView } from './components/QaAndBuildView';
import { ANDROID_PROJECT_FILES } from './data/androidFiles';
import {
  BASE_REDMI_TELEMETRY,
  INITIAL_INSTALLED_APPS,
  INITIAL_OWN_CACHE_FILES,
  SCENARIO_LABELS
} from './data/initialDeviceData';
import {
  CacheClearResult,
  CleaningHistoryEntry,
  DeviceScenarioId,
  DeviceTelemetry,
  LanguageCode,
  MobileTab,
  OwnCacheFile,
  WorkbenchView
} from './types/cleaner';
import { playFeedbackTone, triggerHaptic } from './utils/feedback';
import { buildZipBlob } from './utils/zipBuilder';

const HISTORY_STORAGE_KEY = 'pcr_cache_only_history_v2';

export default function App() {
  const [workbenchView, setWorkbenchView] = useState<WorkbenchView>('prototype');
  const [mobileTab, setMobileTab] = useState<MobileTab>('home');

  const [language, setLanguage] = useState<LanguageCode>('en');
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);

  const [scenarioId, setScenarioId] = useState<DeviceScenarioId>('default_redmi');
  const [telemetry, setTelemetry] = useState<DeviceTelemetry>(BASE_REDMI_TELEMETRY);
  const [ownCacheFiles, setOwnCacheFiles] = useState<OwnCacheFile[]>(INITIAL_OWN_CACHE_FILES);
  const [isClearingCache, setIsClearingCache] = useState(false);
  const [lastClearResult, setLastClearResult] = useState<CacheClearResult | null>(null);
  const clearTimerRef = useRef<number | null>(null);

  const [history, setHistory] = useState<CleaningHistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CleaningHistoryEntry[]) : [];
    } catch {
      return [];
    }
  });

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

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    };
  }, []);

  const handleFeedback = (kind: 'tap' | 'success' = 'tap') => {
    triggerHaptic(hapticsEnabled, kind === 'success' ? [15, 30, 20] : 10);
    playFeedbackTone(soundEnabled, kind);
  };

  const applyScenario = (id: DeviceScenarioId) => {
    handleFeedback('tap');
    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    setIsClearingCache(false);
    setScenarioId(id);
    setLastClearResult(null);

    if (id === 'default_redmi') {
      setTelemetry(BASE_REDMI_TELEMETRY);
      setOwnCacheFiles(INITIAL_OWN_CACHE_FILES);
    } else if (id === 'partial_clear') {
      setTelemetry(BASE_REDMI_TELEMETRY);
      setOwnCacheFiles([
        INITIAL_OWN_CACHE_FILES[0],
        INITIAL_OWN_CACHE_FILES[1],
        { ...INITIAL_OWN_CACHE_FILES[2], locked: true }
      ]);
    } else if (id === 'empty_cache') {
      setTelemetry(BASE_REDMI_TELEMETRY);
      setOwnCacheFiles([]);
    } else if (id === 'low_storage') {
      const GB = 1024 * 1024 * 1024;
      setTelemetry({
        ...BASE_REDMI_TELEMETRY,
        storageUsedBytes: 122.4 * GB,
        ramUsedBytes: 5.2 * GB,
        batteryPercent: 18
      });
      setOwnCacheFiles(INITIAL_OWN_CACHE_FILES);
    } else if (id === 'clear_failure') {
      setTelemetry(BASE_REDMI_TELEMETRY);
      setOwnCacheFiles(INITIAL_OWN_CACHE_FILES.map((f) => ({ ...f, locked: true })));
    }
  };

  const handleRefreshTelemetry = () => {
    setTelemetry((prev) => ({ ...prev }));
  };

  const handleClearOwnCache = () => {
    if (isClearingCache) return;
    setIsClearingCache(true);

    clearTimerRef.current = window.setTimeout(() => {
      const preCacheBytes = ownCacheFiles.reduce((sum, f) => sum + f.sizeBytes, 0);
      const preAvailable = Math.max(0, telemetry.storageTotalBytes - telemetry.storageUsedBytes);

      if (ownCacheFiles.length === 0) {
        const now = Date.now();
        const result: CacheClearResult = {
          status: 'nothing_to_clear',
          filesScanned: 0,
          filesDeleted: 0,
          failedFiles: 0,
          actualBytesCleared: 0,
          preCacheBytes: 0,
          postCacheBytes: 0,
          preAvailableStorageBytes: preAvailable,
          postAvailableStorageBytes: preAvailable,
          timestampMs: now
        };
        setLastClearResult(result);
        setHistory((prev) => [
          {
            id: `hist-${now}`,
            timestampMs: now,
            filesScanned: 0,
            filesDeleted: 0,
            actualBytesDeleted: 0,
            category: 'App Cache',
            status: 'Already Clean'
          },
          ...prev
        ]);
        setIsClearingCache(false);
        return;
      }

      const deleted = ownCacheFiles.filter((f) => !f.locked);
      const remaining = ownCacheFiles.filter((f) => f.locked);
      const clearedBytes = deleted.reduce((sum, f) => sum + f.sizeBytes, 0);
      const postCacheBytes = remaining.reduce((sum, f) => sum + f.sizeBytes, 0);
      const nextUsed = Math.max(0, telemetry.storageUsedBytes - clearedBytes);
      const postAvailable = Math.max(0, telemetry.storageTotalBytes - nextUsed);

      const status =
        deleted.length === 0 && remaining.length > 0
          ? 'failure'
          : remaining.length > 0
            ? 'partial_success'
            : 'success';

      const statusLabel: CleaningHistoryEntry['status'] =
        status === 'success'
          ? 'Success'
          : status === 'partial_success'
            ? 'Partial Success'
            : 'Failure';

      const now = Date.now();
      setOwnCacheFiles(remaining);
      setTelemetry((prev) => ({
        ...prev,
        storageUsedBytes: nextUsed
      }));
      setLastClearResult({
        status,
        filesScanned: ownCacheFiles.length,
        filesDeleted: deleted.length,
        failedFiles: remaining.length,
        actualBytesCleared: clearedBytes,
        preCacheBytes,
        postCacheBytes,
        preAvailableStorageBytes: preAvailable,
        postAvailableStorageBytes: postAvailable,
        timestampMs: now
      });
      setHistory((prev) => [
        {
          id: `hist-${now}`,
          timestampMs: now,
          filesScanned: ownCacheFiles.length,
          filesDeleted: deleted.length,
          actualBytesDeleted: clearedBytes,
          category: 'App Cache',
          status: statusLabel
        },
        ...prev
      ]);
      setIsClearingCache(false);
      if (status !== 'failure') handleFeedback('success');
    }, 380);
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
                telemetry={telemetry}
                ownCacheFiles={ownCacheFiles}
                isClearingCache={isClearingCache}
                lastClearResult={lastClearResult}
                installedApps={INITIAL_INSTALLED_APPS}
                history={history}
                activeTab={mobileTab}
                onTabChange={setMobileTab}
                onLanguageChange={setLanguage}
                onDarkModeChange={setDarkMode}
                onHapticsChange={setHapticsEnabled}
                onSoundChange={setSoundEnabled}
                onRefreshTelemetry={handleRefreshTelemetry}
                onClearOwnCache={handleClearOwnCache}
                onClearHistory={() => setHistory([])}
                onFeedback={handleFeedback}
              />
            </div>

            {/* Right Column: Honest Notice + Cache-Only QA Scenario Switcher */}
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-2">
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 text-sky-500 mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <h1 className="text-base font-bold">
                      Cache-Only Update (v1.1.0 · versionCode 2) — Material 3 Preview &amp; Native Kotlin Source
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Web browsers cannot inspect or clear Android app cache directories or launch system Settings intents. The mobile preview on the left simulates the updated 3-tab Cache-Only workflow, while the complete native Kotlin Android project (<span className="font-mono text-xs">com.smartcleaner.phonecache</span>) is browsable under <strong>Kotlin Source</strong> and downloadable via <strong>Export Android Project</strong>.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-semibold">Cache-Only Test Scenarios</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Test Success, Partial Success, Failure, Empty Cache (0 B), and Low Storage states live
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
              setMobileTab('home');
            }}
          />
        )}
      </main>
    </div>
  );
}
