# Phone Cache Remover — Maximum Smart Cleaner (Android 12+ Kotlin Edition)

**Package:** `com.smartcleaner.phonecache`  
**Target Device:** Redmi Note 9 Pro Max (`curtana`, Android 12 / MIUI 13–14)  
**Minimum SDK:** API 26 (Android 8.0) · **Target SDK:** API 34 (Android 14)  
**Access Model:** 100% Rootless, Scoped Storage (`MediaStore`, Storage Access Framework, `StorageManager`)

---

## Architecture (MVVM + Repository)

- `domain/engine/DeviceTelemetryEngine.kt`: Reads real `StatFs` internal partition sizes, `ActivityManager.MemoryInfo` RAM metrics, `BatteryManager` + `ACTION_BATTERY_CHANGED` temperature/voltage/charging source, and `Build.MODEL`.
- `domain/engine/SystemCacheEngine.kt`: Checks `StorageManager.ACTION_CLEAR_APP_CACHE` (API 31+ / Android 12) and `StorageManager.ACTION_MANAGE_STORAGE` availability via `PackageManager.resolveActivity`, gracefully handles OEM/MIUI missing handlers, and compares pre/post `StatFs` free space on return.
- `domain/engine/MediaAndSafScannerEngine.kt`: Scans app cache, `MediaStore`, and user-selected SAF trees (`DocumentFile`), groups potential duplicates by size then verifies exact byte identity via streaming SHA-256 (`MessageDigest`), detects genuinely empty folders (ignoring hidden `.nomedia` traps), and executes deletions via `MediaStore.createDeleteRequest` (API 30+) and `DocumentFile.delete()`.
- `domain/engine/AppManagerEngine.kt`: Queries launcher-capable packages via `<queries>` (no broad `QUERY_ALL_PACKAGES`), exposes Launch, App Details, App Storage Settings, and Uninstall intents.
- `data/local/*`: Room database (`cleaning_history` table) storing scanned counts, actual deleted files, and actual recovered bytes.
- `data/preferences/*`: DataStore Preferences persisting Bengali (`bn`) / English (`en`) locale, Dark/Light theme, haptics, sound effects, and SAF URI.

---

## Building the APK in Android Studio

1. Open the `/android` directory in **Android Studio Koala / Ladybug** (AGP 8.5.2, JDK 17).
2. Sync Gradle (`File > Sync Project with Gradle Files`).
3. Build a debug APK via terminal inside `/android`:
   ```bash
   ./gradlew assembleDebug
   ```
   Output APK: `app/build/outputs/apk/debug/app-debug.apk`
4. To build a signed **Release APK** and **Google Play App Bundle (.aab)**, create `android/keystore.properties` (never commit this file to git):
   ```properties
   storeFile=/path/to/upload-keystore.jks
   storePassword=YOUR_STORE_PASSWORD
   keyAlias=upload
   keyPassword=YOUR_KEY_PASSWORD
   ```
   Or generate a new upload keystore first:
   ```bash
   keytool -genkey -v -keystore upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
   ```
   Then build & verify both artifacts:
   ```bash
   ./gradlew assembleRelease bundleRelease
   cp app/build/outputs/apk/release/app-release.apk ../src/Phone-Cache-Remover.apk
   cp app/build/outputs/bundle/release/app-release.aab ../src/Phone-Cache-Remover.aab
   apksigner verify --verbose ../src/Phone-Cache-Remover.apk
   ```

## Installing & Testing on Redmi Note 9 Pro Max (Android 12)

1. Enable **Developer Options** and **USB Debugging** on your Redmi Note 9 Pro Max (`Settings > About phone > Tap MIUI version 7 times`, then `Additional settings > Developer options > USB debugging`).
2. Connect via USB and install:
   ```bash
   adb install -r app/build/outputs/apk/debug/app-debug.apk
   ```
3. Run local unit tests and connected instrumented tests:
   ```bash
   ./gradlew testDebugUnitTest
   ./gradlew connectedDebugAndroidTest
   ```
4. **MIUI Note:** Some MIUI 13/14 builds strip or redirect `StorageManager.ACTION_CLEAR_APP_CACHE`. `SystemCacheEngine` checks `PackageManager.resolveActivity` before launching and falls back cleanly to `ACTION_MANAGE_STORAGE` or individual App Storage Settings without crashing.
