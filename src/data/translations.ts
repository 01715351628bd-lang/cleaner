import { LanguageCode } from '../types/cleaner';

export interface TranslationStrings {
  appName: string;
  appEdition: string;
  navHome: string;
  navApps: string;
  navSettings: string;
  totalStorage: string;
  availableStorage: string;
  freeSpace: string;
  usedOf: string;
  refresh: string;
  ownCacheTitle: string;
  ownCacheSubtitle: string;
  cacheFilesCount: string;
  clearAppCache: string;
  clearingAppCache: string;
  statusSuccessTitle: string;
  statusPartialTitle: string;
  statusFailureTitle: string;
  statusEmptyTitle: string;
  beforeAfterTitle: string;
  appCacheLabel: string;
  availableStorageLabel: string;
  otherAppsTitle: string;
  otherAppsExplain: string;
  manageInstalledApps: string;
  openAndroidStorage: string;
  openedSettingsNotice: string;
  lastCleaningResult: string;
  neverCleaned: string;
  cleaningHistory: string;
  clearHistory: string;
  viewInSettings: string;
  searchApps: string;
  appInfo: string;
  storageSettings: string;
  systemAppBadge: string;
  userAppBadge: string;
  languageLabel: string;
  darkModeLabel: string;
  hapticsLabel: string;
  soundLabel: string;
  privacyTitle: string;
  privacyBody: string;
  done: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
  en: {
    appName: 'Phone Cache Remover',
    appEdition: 'Cache-Only Smart Cleaner',
    navHome: 'Dashboard',
    navApps: 'Other Apps',
    navSettings: 'Settings',
    totalStorage: 'Total Storage',
    availableStorage: 'Available Storage',
    freeSpace: 'free',
    usedOf: 'of',
    refresh: 'Refresh',
    ownCacheTitle: "This App's Cache Size",
    ownCacheSubtitle:
      'Clears only temporary files inside cacheDir and externalCacheDir. Databases, preferences, and personal files are untouched.',
    cacheFilesCount: 'cache file(s)',
    clearAppCache: 'Clear App Cache',
    clearingAppCache: 'Clearing App Cache...',
    statusSuccessTitle: 'Cache Cleared Successfully',
    statusPartialTitle: 'Partially Cleared',
    statusFailureTitle: 'Failed to Clear Cache',
    statusEmptyTitle: 'Cache Already Empty',
    beforeAfterTitle: 'Before & After Storage',
    appCacheLabel: 'App Cache',
    availableStorageLabel: 'Available Storage',
    otherAppsTitle: 'Other Apps Cache Management',
    otherAppsExplain:
      "Without root on Android 12+, third-party apps cannot read or silently clear other apps' private caches. Open an app's App Info or Storage Settings below to clear its cache via Android's authorized screen.",
    manageInstalledApps: 'Manage Installed Apps',
    openAndroidStorage: 'Android Storage Settings',
    openedSettingsNotice:
      'Opened Android system settings. Any cache cleared there is handled directly by Android OS.',
    lastCleaningResult: 'Last Cleaning Result',
    neverCleaned: 'No cache cleaning recorded yet',
    cleaningHistory: 'Cleaning History',
    clearHistory: 'Clear History',
    viewInSettings: 'Manage in Settings',
    searchApps: 'Search installed apps...',
    appInfo: 'App Info',
    storageSettings: 'Storage Settings',
    systemAppBadge: 'System App',
    userAppBadge: 'Installed App',
    languageLabel: 'Language',
    darkModeLabel: 'Dark Mode',
    hapticsLabel: 'Haptic Feedback',
    soundLabel: 'Optional Sound Effects',
    privacyTitle: 'Cache-Only Safety & Privacy',
    privacyBody:
      "Clears only this app's cacheDir & externalCacheDir. Never deletes user photos, videos, audio, downloads, documents, databases, preferences, or login sessions.",
    done: 'Done'
  },
  bn: {
    appName: 'ফোন ক্যাশে রিমুভার',
    appEdition: 'ক্যাশে-অনলি স্মার্ট ক্লিনার',
    navHome: 'ড্যাশবোর্ড',
    navApps: 'অন্যান্য অ্যাপ',
    navSettings: 'সেটিংস',
    totalStorage: 'মোট স্টোরেজ',
    availableStorage: 'খালি স্টোরেজ',
    freeSpace: 'খালি',
    usedOf: 'এর মধ্যে',
    refresh: 'রিফ্রেশ',
    ownCacheTitle: 'এই অ্যাপের ক্যাশে সাইজ',
    ownCacheSubtitle:
      'শুধুমাত্র cacheDir এবং externalCacheDir-এর অস্থায়ী ক্যাশে পরিষ্কার করে। ডাটাবেজ, সেটিংস ও ব্যক্তিগত ফাইল সম্পূর্ণ নিরাপদ থাকে।',
    cacheFilesCount: 'টি ক্যাশে ফাইল',
    clearAppCache: 'অ্যাপ ক্যাশে মুছুন',
    clearingAppCache: 'অ্যাপ ক্যাশে মোছা হচ্ছে...',
    statusSuccessTitle: 'ক্যাশে সফলভাবে পরিষ্কার হয়েছে',
    statusPartialTitle: 'আংশিক পরিষ্কার হয়েছে',
    statusFailureTitle: 'ক্যাশে পরিষ্কার ব্যর্থ হয়েছে',
    statusEmptyTitle: 'ক্যাশে ইতিমধ্যেই খালি',
    beforeAfterTitle: 'আগে এবং পরের স্টোরেজ',
    appCacheLabel: 'অ্যাপ ক্যাশে',
    availableStorageLabel: 'খালি স্টোরেজ',
    otherAppsTitle: 'অন্যান্য অ্যাপের ক্যাশে ব্যবস্থাপনা',
    otherAppsExplain:
      'রুট ছাড়া অ্যান্ড্রয়েড ১২+ এ অন্য অ্যাপের প্রাইভেট ক্যাশে সরাসরি মোছা যায় না। নিচে থেকে সংশ্লিষ্ট অ্যাপের App Info বা Storage Settings খুলে অ্যান্ড্রয়েডের অনুমোদিত স্ক্রিন থেকে ক্যাশে মুছুন।',
    manageInstalledApps: 'ইনস্টল করা অ্যাপ দেখুন',
    openAndroidStorage: 'অ্যান্ড্রয়েড স্টোরেজ সেটিংস',
    openedSettingsNotice:
      'অ্যান্ড্রয়েড সিস্টেম সেটিংস খোলা হয়েছে। সেখানে ক্যাশে পরিষ্কার সরাসরি অ্যান্ড্রয়েড ওএস নিয়ন্ত্রণ করে।',
    lastCleaningResult: 'সর্বশেষ পরিষ্কারের ফলাফল',
    neverCleaned: 'এখনো কোনো ক্যাশে পরিষ্কার করা হয়নি',
    cleaningHistory: 'পরিষ্কারের ইতিহাস',
    clearHistory: 'ইতিহাস মুছুন',
    viewInSettings: 'সেটিংসে দেখুন',
    searchApps: 'ইনস্টল করা অ্যাপ খুঁজুন...',
    appInfo: 'অ্যাপ তথ্য',
    storageSettings: 'স্টোরেজ সেটিংস',
    systemAppBadge: 'সিস্টেম অ্যাপ',
    userAppBadge: 'ইনস্টল করা অ্যাপ',
    languageLabel: 'ভাষা',
    darkModeLabel: 'ডার্ক মোড',
    hapticsLabel: 'হ্যাপটিক ফিডব্যাক',
    soundLabel: 'সাউন্ড ইফেক্ট',
    privacyTitle: 'ক্যাশে-অনলি নিরাপত্তা ও গোপনীয়তা',
    privacyBody:
      'শুধুমাত্র এই অ্যাপের ক্যাশে পরিষ্কার করে। ছবি, ভিডিও, অডিও, ডাউনলোড, ডকুমেন্ট, ডাটাবেজ, পছন্দ বা লগইন সেশন কখনোই মুছে ফেলা হয় না।',
    done: 'সম্পন্ন'
  }
};
