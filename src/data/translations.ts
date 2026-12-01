import { LanguageCode } from '../types/cleaner';

export interface TranslationStrings {
  appName: string;
  appEdition: string;
  navHome: string;
  navCleaner: string;
  navStorage: string;
  navApps: string;
  navSettings: string;
  oneTapClean: string;
  scanStorage: string;
  cancelScan: string;
  scanningLabel: string;
  scanInterrupted: string;
  freeSpace: string;
  usedOf: string;
  detectedJunk: string;
  scannableFiles: string;
  estimatedRemovable: string;
  lastCleaningReport: string;
  neverCleaned: string;
  ramMonitor: string;
  batteryMonitor: string;
  permissionTitle: string;
  permissionBody: string;
  grantPermission: string;
  systemCacheTitle: string;
  systemCacheExplain: string;
  openClearAppCache: string;
  openManageStorage: string;
  junkFilesTitle: string;
  emptyFoldersTitle: string;
  cleanSelected: string;
  removeSelected: string;
  duplicatesTab: string;
  largeFilesTab: string;
  duplicatesHint: string;
  deleteSelected: string;
  originalTag: string;
  allFilter: string;
  searchApps: string;
  launch: string;
  appInfo: string;
  storageSettings: string;
  uninstall: string;
  languageLabel: string;
  darkModeLabel: string;
  hapticsLabel: string;
  soundLabel: string;
  cleaningHistory: string;
  clearHistory: string;
  privacyTitle: string;
  privacyBody: string;
  confirmDeleteTitle: string;
  confirmDeleteBody: string;
  cancel: string;
  confirmDeleteBtn: string;
  reportTitle: string;
  done: string;
  recovered: string;
  filesDeleted: string;
  scannedCount: string;
  eligibleCount: string;
  skippedCount: string;
  failedCount: string;
  systemCacheStatus: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
  en: {
    appName: 'Phone Cache Remover',
    appEdition: 'Maximum Smart Cleaner',
    navHome: 'Home',
    navCleaner: 'Cleaner',
    navStorage: 'Storage',
    navApps: 'Apps',
    navSettings: 'Settings',
    oneTapClean: 'One Tap Clean',
    scanStorage: 'Scan Storage',
    cancelScan: 'Cancel Scan',
    scanningLabel: 'Scanning accessible storage...',
    scanInterrupted: 'Scan interrupted cleanly by user',
    freeSpace: 'free',
    usedOf: 'of',
    detectedJunk: 'Detected Junk',
    scannableFiles: 'Scannable Files',
    estimatedRemovable: 'Estimated Removable',
    lastCleaningReport: 'Last Cleaning Report',
    neverCleaned: 'Not cleaned yet',
    ramMonitor: 'RAM Monitor',
    batteryMonitor: 'Battery Monitor',
    permissionTitle: 'Storage Permission Required',
    permissionBody:
      'Scoped MediaStore permission is needed to scan photos, videos, audio, and large files. Nothing leaves your device.',
    grantPermission: 'Grant Storage Access',
    systemCacheTitle: 'System Cache Cleaner',
    systemCacheExplain:
      'Without root, Android requires explicit user confirmation via system dialogs to clear other apps\' caches.',
    openClearAppCache: 'Clear App Cache Dialog',
    openManageStorage: 'Manage Storage',
    junkFilesTitle: 'Eligible Junk & Leftovers',
    emptyFoldersTitle: 'Empty Folders',
    cleanSelected: 'Clean Selected',
    removeSelected: 'Remove Selected',
    duplicatesTab: 'Duplicates',
    largeFilesTab: 'Large Files',
    duplicatesHint: 'SHA-256 verified · 1 copy kept unselected by default',
    deleteSelected: 'Delete Selected',
    originalTag: 'Keep (Original)',
    allFilter: 'All',
    searchApps: 'Search installed apps...',
    launch: 'Launch',
    appInfo: 'App Info',
    storageSettings: 'Storage Settings',
    uninstall: 'Uninstall',
    languageLabel: 'Language',
    darkModeLabel: 'Dark Mode',
    hapticsLabel: 'Haptic Feedback',
    soundLabel: 'Optional Sound Effects',
    cleaningHistory: 'Cleaning History',
    clearHistory: 'Clear History',
    privacyTitle: 'Rootless Security & Privacy',
    privacyBody:
      'No root commands, no hidden APIs, no background deletion, and no uploads. Personal media, APKs, and databases are never auto-deleted.',
    confirmDeleteTitle: 'Confirm File Deletion',
    confirmDeleteBody: 'Only authorized user-selected items will be permanently removed.',
    cancel: 'Cancel',
    confirmDeleteBtn: 'Delete Permanently',
    reportTitle: 'Smart Cleaning Report',
    done: 'Done',
    recovered: 'Actual Space Recovered',
    filesDeleted: 'Files Deleted',
    scannedCount: 'Total Scanned',
    eligibleCount: 'Total Eligible',
    skippedCount: 'Skipped',
    failedCount: 'Failed',
    systemCacheStatus: 'System Cache Request'
  },
  bn: {
    appName: 'ফোন ক্যাশে রিমুভার',
    appEdition: 'ম্যাক্সিমাম স্মার্ট ক্লিনার',
    navHome: 'হোম',
    navCleaner: 'ক্লিনার',
    navStorage: 'স্টোরেজ',
    navApps: 'অ্যাপস',
    navSettings: 'সেটিংস',
    oneTapClean: 'ওয়ান ট্যাপ ক্লিন',
    scanStorage: 'স্টোরেজ স্ক্যান',
    cancelScan: 'স্ক্যান বাতিল',
    scanningLabel: 'অনুমোদিত স্টোরেজ স্ক্যান হচ্ছে...',
    scanInterrupted: 'ব্যবহারকারী স্ক্যান বাতিল করেছেন',
    freeSpace: 'খালি আছে',
    usedOf: 'এর মধ্যে',
    detectedJunk: 'শনাক্তকৃত জাঙ্ক',
    scannableFiles: 'স্ক্যানযোগ্য ফাইল',
    estimatedRemovable: 'সম্ভাব্য খালি জায়গা',
    lastCleaningReport: 'সর্বশেষ ক্লিনিং রিপোর্ট',
    neverCleaned: 'এখনো পরিষ্কার করা হয়নি',
    ramMonitor: 'র‍্যাম মনিটর',
    batteryMonitor: 'ব্যাটারি মনিটর',
    permissionTitle: 'স্টোরেজ অনুমতি প্রয়োজন',
    permissionBody:
      'ছবি, ভিডিও, অডিও ও বড় ফাইল স্ক্যান করতে স্কোপড মিডিয়াস্টোর অনুমতি প্রয়োজন। কোনো তথ্য বাইরে পাঠানো হয় না।',
    grantPermission: 'অনুমতি দিন',
    systemCacheTitle: 'সিস্টেম ক্যাশে ক্লিনার',
    systemCacheExplain:
      'রুট ছাড়া অন্য অ্যাপের ক্যাশে মুছতে অ্যান্ড্রয়েডের অফিসিয়াল সিস্টেম কনফার্মেশন ডায়ালগ প্রয়োজন।',
    openClearAppCache: 'সিস্টেম ক্যাশে ডায়ালগ',
    openManageStorage: 'স্টোরেজ ম্যানেজার',
    junkFilesTitle: 'যোগ্য জাঙ্ক ও অস্থায়ী ফাইল',
    emptyFoldersTitle: 'খালি ফোল্ডার',
    cleanSelected: 'নির্বাচিত পরিষ্কার',
    removeSelected: 'ফোল্ডার মুছুন',
    duplicatesTab: 'ডুপ্লিকেট',
    largeFilesTab: 'বড় ফাইল',
    duplicatesHint: 'SHA-256 যাচাইকৃত · ১টি কপি ডিফল্টভাবে রাখা হয়েছে',
    deleteSelected: 'নির্বাচিত মুছুন',
    originalTag: 'মূল কপি (রাখা হবে)',
    allFilter: 'সব',
    searchApps: 'ইনস্টল করা অ্যাপ খুঁজুন...',
    launch: 'চালু করুন',
    appInfo: 'অ্যাপ তথ্য',
    storageSettings: 'স্টোরেজ সেটিংস',
    uninstall: 'আনইনস্টল',
    languageLabel: 'ভাষা',
    darkModeLabel: 'ডার্ক মোড',
    hapticsLabel: 'হ্যাপটিক ফিডব্যাক',
    soundLabel: 'সাউন্ড ইফেক্ট',
    cleaningHistory: 'ক্লিনিং ইতিহাস',
    clearHistory: 'ইতিহাস মুছুন',
    privacyTitle: 'রুটবিহীন নিরাপত্তা ও গোপনীয়তা',
    privacyBody:
      'কোনো রুট কমান্ড বা গোপন এপিআই নেই। ব্যক্তিগত ছবি, ভিডিও, APK বা ডাটাবেজ কখনোই স্বয়ংক্রিয়ভাবে মোছা হয় না।',
    confirmDeleteTitle: 'ফাইল মোছা নিশ্চিত করুন',
    confirmDeleteBody: 'শুধুমাত্র আপনার নির্বাচিত অনুমোদিত ফাইলগুলো স্থায়ীভাবে মোছা হবে।',
    cancel: 'বাতিল',
    confirmDeleteBtn: 'স্থায়ীভাবে মুছুন',
    reportTitle: 'স্মার্ট ক্লিনিং রিপোর্ট',
    done: 'সম্পন্ন',
    recovered: 'প্রকৃত উদ্ধারকৃত জায়গা',
    filesDeleted: 'মোছা ফাইল',
    scannedCount: 'মোট স্ক্যান',
    eligibleCount: 'যোগ্য ফাইল',
    skippedCount: 'বাদ দেওয়া',
    failedCount: 'ব্যর্থ',
    systemCacheStatus: 'সিস্টেম ক্যাশে স্ট্যাটাস'
  }
};
