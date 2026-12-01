import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Search } from 'lucide-react';
import { ANDROID_PROJECT_FILES, AndroidProjectFile } from '../data/androidFiles';

const CATEGORIES: Array<'All' | AndroidProjectFile['category']> = [
  'All',
  'Domain Engines',
  'Data & Room',
  'Compose UI',
  'Manifest & Res',
  'Gradle',
  'Tests & Docs'
];

interface KotlinSourceExplorerProps {
  onExportZip: () => void;
}

export const KotlinSourceExplorer: React.FC<KotlinSourceExplorerProps> = ({ onExportZip }) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | AndroidProjectFile['category']>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPath, setSelectedPath] = useState<string>(
    ANDROID_PROJECT_FILES.find((f) => f.path.endsWith('MediaAndSafScannerEngine.kt'))?.path ??
      ANDROID_PROJECT_FILES[0]?.path ??
      ''
  );
  const [copied, setCopied] = useState(false);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ANDROID_PROJECT_FILES.filter((file) => {
      const catMatch = selectedCategory === 'All' || file.category === selectedCategory;
      const searchMatch =
        !q || file.path.toLowerCase().includes(q) || file.content.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [selectedCategory, searchQuery]);

  const activeFile = useMemo(
    () => ANDROID_PROJECT_FILES.find((f) => f.path === selectedPath) ?? filteredFiles[0] ?? null,
    [selectedPath, filteredFiles]
  );

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard denials
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-semibold">Android Studio Kotlin Source ({ANDROID_PROJECT_FILES.length} Files)</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Package <span className="font-mono text-xs">com.smartcleaner.phonecache</span> · Min SDK 26 · Target SDK 34 · Jetpack Compose Material 3
          </p>
        </div>

        <button
          type="button"
          onClick={onExportZip}
          className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Download Full Android Project (.zip)
        </button>
      </div>

      {/* Category Filter Segmented Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setSelectedCategory(category)}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === category
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-4 items-stretch">
        {/* File Tree */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col overflow-hidden h-[640px]">
          <div className="p-3 border-b border-slate-200 dark:border-slate-800">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter Kotlin, XML, or Gradle..."
                className="w-full min-h-[38px] pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
            {filteredFiles.length === 0 ? (
              <div className="p-4 text-xs text-slate-500">No project files match that query.</div>
            ) : (
              filteredFiles.map((file) => {
                const isSelected = activeFile?.path === file.path;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors ${
                      isSelected
                        ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <FileCode2 className="w-4 h-4 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate">{file.name}</p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {file.path}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Code Viewer */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col overflow-hidden h-[640px]">
          {activeFile ? (
            <>
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-mono font-semibold truncate">{activeFile.path}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {activeFile.category} · {activeFile.content.split('\n').length} lines
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy File'}
                </button>
              </div>
              <pre className="flex-1 overflow-auto p-4 text-xs leading-relaxed font-mono text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-[#0B0F17]">
                <code>{activeFile.content}</code>
              </pre>
            </>
          ) : (
            <div className="p-6 text-sm text-slate-500">Select a file to inspect its source.</div>
          )}
        </div>
      </div>
    </div>
  );
};
