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
    title: 'Own App Cache Clear (Success)',
    verificationMethod: 'AppCacheEngineTest.kt + Interactive Dashboard',
    expectedBehavior:
      "Clears all files strictly inside cacheDir and externalCacheDir, updates before/after storage & cache size, and logs exact bytes in Room history.",
    scenarioId: 'default_redmi'
  },
  {
    id: 2,
    title: 'Partial Cache Clear (Locked File)',
    verificationMethod: 'Interactive Prototype Scenario',
    expectedBehavior:
      'Deletes unlocked cache files, skips locked files, reports actual bytes removed (excluding locked bytes), and shows Partial Success banner.',
    scenarioId: 'partial_clear'
  },
  {
    id: 3,
    title: 'Cache Clear Failure (All Locked)',
    verificationMethod: 'Interactive Prototype Scenario',
    expectedBehavior:
      'Reports 0 B removed and displays explicit Failure status without fabricating reclaimed bytes.',
    scenarioId: 'clear_failure'
  },
  {
    id: 4,
    title: 'Empty Cache (0 B)',
    verificationMethod: 'AppCacheEngineTest.kt + Empty Cache Scenario',
    expectedBehavior:
      "Shows 0 B for this app's cache size and displays Already Empty notice with 0 B cleared.",
    scenarioId: 'empty_cache'
  },
  {
    id: 5,
    title: 'filesDir, Databases & Preferences Preservation',
    verificationMethod: 'AppCacheEngineTest.kt + CleanerInstrumentedTest.kt',
    expectedBehavior:
      'Verifies Room phone_cache_remover.db, DataStore user_settings, and filesDir remain intact after Clear App Cache.'
  },
  {
    id: 6,
    title: 'Other Apps Cache Management (Android 12+)',
    verificationMethod: 'AppsScreen.kt + AppManagerEngine.kt',
    expectedBehavior:
      "Opens each app's authorized App Info or Storage Settings page and explicitly states Android manages other apps' caches."
  },
  {
    id: 7,
    title: 'Low Storage Telemetry (<5% Free)',
    verificationMethod: 'Interactive Prototype Scenario + DeviceTelemetryEngine.kt',
    expectedBehavior:
      'Displays Total Storage and Available Storage accurately from StatFs without requesting shared-storage permissions.',
    scenarioId: 'low_storage'
  },
  {
    id: 8,
    title: 'Upgrade Compatibility (versionCode 1 → 2)',
    verificationMethod: 'android/app/build.gradle.kts + Room Schema',
    expectedBehavior:
      'Preserves applicationId com.smartcleaner.phonecache, Room DB version 1, and increments versionCode to 2 (v1.1.0).'
  }
];

interface QaAndBuildViewProps {
  onApplyScenarioInPrototype: (scenario: DeviceScenarioId) => void;
}

export const QaAndBuildView: React.FC<QaAndBuildViewProps> = ({ onApplyScenarioInPrototype }) => {
  const [checkedIds, setCheckedIds] = useState<number[]>([1, 5, 8]);

  const toggleCheck = (id: number) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-4">
        <h2 className="text-xl font-bold">Cache-Only QA Checklist &amp; Android Build Pipeline</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Because this web container has no pre-installed Android SDK / JDK and 4 GB RAM, APK compilation runs locally in Android Studio or via the GitHub Actions workflow in <span className="font-mono text-xs">/android/.github/workflows/android-release.yml</span>.
        </p>
      </div>

      {/* APK & AAB Release Build Commands */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-sky-500" />
          <h3 className="text-base font-semibold">Build &amp; Verify APK / AAB (v1.1.0 · versionCode 2)</h3>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="space-y-2">
            <p className="font-semibold">1. Unit Tests &amp; Release APK / AAB</p>
            <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-100 font-mono overflow-x-auto leading-relaxed">
{`cd android
cp keystore.properties.example keystore.properties
./gradlew testDebugUnitTest assembleRelease bundleRelease
apksigner verify --verbose app/build/outputs/apk/release/app-release.apk`}
            </pre>
          </div>
          <div className="space-y-2">
            <p className="font-semibold">2. Install Update Preserving Existing User Data</p>
            <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-100 font-mono overflow-x-auto leading-relaxed">
{`adb install -r app/build/outputs/apk/release/app-release.apk
# Or build debug APK for local testing:
./gradlew assembleDebug`}
            </pre>
          </div>
        </div>
      </div>

      {/* Cache-Only QA Checklist */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-emerald-500" />
            <h3 className="text-base font-semibold">Cache-Only Verification Matrix ({checkedIds.length}/{QA_CASES.length})</h3>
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
