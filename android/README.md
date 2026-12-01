# Phone Cache Remover — Cache-Only Smart Cleaner (Android 12+ Kotlin Edition)

**Package:** `com.smartcleaner.phonecache`  
**Version:** `1.1.0` (`versionCode = 2`)  
**Minimum SDK:** API 26 (Android 8.0) · **Target SDK:** API 34 (Android 14)  
**Access Model:** 100% Rootless, Cache-Only (Zero storage/media permissions, zero shared-storage deletion)

---

## Architecture (MVVM + Repository)

- `domain/engine/DeviceTelemetryEngine.kt`: Reads real `StatFs` internal total/available storage, `ActivityManager.MemoryInfo` RAM metrics, `BatteryManager` info, and `Build.MODEL`.
- `domain/engine/AppCacheEngine.kt`: Measures and clears **only** this application's `context.cacheDir` and `context.externalCacheDir` with canonical-path containment checks and exact byte accounting (`SUCCESS`, `PARTIAL_SUCCESS`, `FAILURE`, `NOTHING_TO_CLEAR`). Never touches `filesDir`, databases, DataStore preferences, or shared storage.
- `domain/engine/AppManagerEngine.kt`: Queries launcher-capable packages via `<queries>` (no `QUERY_ALL_PACKAGES`) and builds authorized `Settings.ACTION_APPLICATION_DETAILS_SETTINGS` / `android.settings.APPLICATION_STORAGE_SETTINGS` intents so users can manage other apps' caches inside Android's own UI.
- `domain/engine/SystemCacheEngine.kt`: Resolves Android's `StorageManager.ACTION_MANAGE_STORAGE` / `Settings.ACTION_INTERNAL_STORAGE_SETTINGS` for user-initiated storage management without claiming other apps' caches were silently cleared.
- `data/local/*` & `data/preferences/*`: Preserved Room database (`phone_cache_remover.db`, version 1) and DataStore (`user_settings`) maintaining user settings and cleaning history across app updates.

---

## Building the APK / AAB in Android Studio

1. Open `/android` in **Android Studio Koala / Ladybug** (AGP 8.5.2, JDK 17).
2. Sync Gradle (`File > Sync Project with Gradle Files`).
3. Build a debug APK or run unit tests via terminal inside `/android`:
   ```bash
   ./gradlew testDebugUnitTest assembleDebug
   ```
   Output APK: `app/build/outputs/apk/debug/app-debug.apk`
4. To build a signed **Release APK** and **Google Play App Bundle (.aab)**, create `android/keystore.properties` (never commit this file to git):
   ```properties
   storeFile=/path/to/upload-keystore.jks
   storePassword=YOUR_STORE_PASSWORD
   keyAlias=upload
   keyPassword=YOUR_KEY_PASSWORD
   ```
   Then build & verify:
   ```bash
   ./gradlew assembleRelease bundleRelease
   apksigner verify --verbose app/build/outputs/apk/release/app-release.apk
   ```
