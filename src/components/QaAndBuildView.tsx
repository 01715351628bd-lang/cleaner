import React, { useState } from 'react';
import { CheckSquare, ClipboardCheck, Terminal } from 'lucide-react';
import { DeviceScenarioId } from '../types/cleaner';

interface QaCase {
  id: number;
  title: string;
  verificationMethod: string;
  expectedBehavior: string;
  scenarioId?: DeviceScenarioId;
}

const QA_CASES: QaCase[] = [
  {
    id: 1,
    title: 'Fresh installation',
    verificationMethod: 'Android Instrumented Test + First-launch state',
    expectedBehavior: 'Room DB starts empty, DataStore defaults to EN + Dark Mode, Last Cleaning shows Not cleaned yet.',
    scenarioId: 'default_redmi'
  },
  {
    id: 2,
    title: 'Storage permission denied',
    verificationMethod: 'Interactive Prototype Scenario + Permission launcher callback',
    expectedBehavior: 'Displays scoped rationale card, skips MediaStore queries safely without SecurityException crashes.',
    scenarioId: 'permission_denied'
  },
  {
    id: 3,
    title: 'Storage permission granted',
    verificationMethod: 'On-device Redmi Note 9 Pro Max verification',
    expectedBehavior: 'MediaStore returns images, videos, audio, documents; scan snapshot populates counts accurately.',
    scenarioId: 'default_redmi'
  },
  {
    id: 4,
    title: 'Empty storage / zero junk',
    verificationMethod: 'Interactive Prototype Scenario',
    expectedBehavior: 'Displays zero removable bytes and empty-state guidance without fabricating junk numbers.',
    scenarioId: 'empty_storage'
  },
  {
    id: 5,
    title: 'Large files (>20 MB)',
    verificationMethod: 'MediaAndSafScannerEngine + Storage tab sort/filter',
    expectedBehavior: 'Correctly classifies Videos/Images/Audio/Docs/Other and sorts Largest/Smallest/Newest/Oldest.'
  },
  {
    id: 6,
    title: 'Duplicate files (SHA-256)',
    verificationMethod: 'Unit Test + Storage Duplicates tab',
    expectedBehavior: 'Groups identical byte sizes first, confirms via SHA-256, keeps 1st original copy unselected by default.'
  },
  {
    id: 7,
    title: 'Protected folders & hidden .nomedia',
    verificationMethod: 'DuplicateHashEngineTest.kt (Unit Test)',
    expectedBehavior: '/DCIM, /Android/data, .apk, .db, and folders with hidden files are excluded from auto-clean & empty folder deletion.'
  },
  {
    id: 8,
    title: 'System cache cleaning request',
    verificationMethod: 'Interactive Prototype Scenario + CleanerInstrumentedTest.kt',
    expectedBehavior: 'Checks ACTION_CLEAR_APP_CACHE via resolveActivity, falls back cleanly on MIUI if missing, compares StatFs delta.',
    scenarioId: 'miui_missing_intent'
  },
  {
    id: 9,
    title: 'Interrupted scanning',
    verificationMethod: 'Coroutine Job.cancel() + Interactive Scan Cancel button',
    expectedBehavior: 'Cancels SHA-256/MediaStore loop cleanly via ensureActive(), updates UI to interrupted state.'
  },
  {
    id: 10,
    title: 'Failed / skipped deletion',
    verificationMethod: 'Cleaning Report accounting (corrupted_partial_update.chk & MediaStore Deny)',
    expectedBehavior: 'Never adds failed or denied bytes to actualBytesRecovered; logs accurate failedOperations count.'
  },
  {
    id: 11,
    title: 'Android 12 (API 31) compatibility',
    verificationMethod: 'Manifest + MediaStore.createDeleteRequest + ACTION_CLEAR_APP_CACHE',
    expectedBehavior: 'Uses READ_EXTERNAL_STORAGE (maxSdk 32), MediaStore IntentSender delete sheet, and AppCompat locales.'
  },
  {
    id: 12,
    title: 'Low storage conditions (<5% free)',
    verificationMethod: 'Interactive Prototype Scenario',
    expectedBehavior: 'Displays elevated storage utilization ring accurately and prioritizes large/junk recovery.',
    scenarioId: 'low_storage'
  }
];

interface QaAndBuildViewProps {
  onApplyScenarioInPrototype: (scenario: DeviceScenarioId) => void;
}

export const QaAndBuildView: React.FC<QaAndBuildViewProps> = ({ onApplyScenarioInPrototype }) => {
  const [checkedIds, setCheckedIds] = useState<number[]>([1, 7, 11]);

  const toggleCheck = (id: number) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-4">
        <h2 className="text-xl font-bold">QA Verification Matrix & APK Build Instructions</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Because this web sandbox cannot compile APKs or execute Android Instrumentation tests directly, no test results are fabricated. Below are the real unit/instrumented test cases included in <span className="font-mono text-xs">/android/app/src/</span> alongside interactive prototype scenarios you can verify right now.
        </p>
      </div>

      {/* APK Build Commands */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-sky-500" />
          <h3 className="text-base font-semibold">Build & Install on Redmi Note 9 Pro Max (Android 12)</h3>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="space-y-2">
            <p className="font-semibold">1. Build Debug APK & Run Gradle Tests</p>
            <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-100 font-mono overflow-x-auto leading-relaxed">
{`cd android
./gradlew testDebugUnitTest
./gradlew assembleDebug
# Output: app/build/outputs/apk/debug/app-debug.apk`}
            </pre>
          </div>
          <div className="space-y-2">
            <p className="font-semibold">2. Install via ADB & Run Device Instrumentation Tests</p>
            <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-100 font-mono overflow-x-auto leading-relaxed">
{`adb devices
adb install -r app/build/outputs/apk/debug/app-debug.apk
./gradlew connectedDebugAndroidTest`}
            </pre>
          </div>
        </div>
      </div>

      {/* 12-Case QA Matrix */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-emerald-500" />
            <h3 className="text-base font-semibold">Module 16 Test Checklist ({checkedIds.length}/12 Marked)</h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Track manual QA sign-off on your device
          </span>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          {QA_CASES.map((tc) => {
            const checked = checkedIds.includes(tc.id);
            return (
              <div key={tc.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleCheck(tc.id)}
                    aria-label={`Toggle QA case ${tc.title}`}
                    className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border transition-colors shrink-0 ${
                      checked
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {checked && <CheckSquare className="w-3.5 h-3.5" />}
                  </button>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold tabular-nums">
                      {String(tc.id).padStart(2, '0')}. {tc.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{tc.expectedBehavior}</p>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      Verification: {tc.verificationMethod}
                    </p>
                  </div>
                </div>

                {tc.scenarioId && (
                  <button
                    type="button"
                    onClick={() => onApplyScenarioInPrototype(tc.scenarioId!)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 self-start md:self-center"
                  >
                    Test in Prototype
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
