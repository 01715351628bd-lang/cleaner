package com.smartcleaner.phonecache.data.repository

import android.app.PendingIntent
import android.content.Intent
import android.net.Uri
import com.smartcleaner.phonecache.data.local.CleaningHistoryDao
import com.smartcleaner.phonecache.data.local.CleaningHistoryEntity
import com.smartcleaner.phonecache.data.model.BatteryStats
import com.smartcleaner.phonecache.data.model.CleaningReport
import com.smartcleaner.phonecache.data.model.DeviceIdentity
import com.smartcleaner.phonecache.data.model.EmptyFolderItem
import com.smartcleaner.phonecache.data.model.InstalledAppInfo
import com.smartcleaner.phonecache.data.model.RamStats
import com.smartcleaner.phonecache.data.model.ScanSnapshot
import com.smartcleaner.phonecache.data.model.ScannableFileItem
import com.smartcleaner.phonecache.data.model.StorageStats
import com.smartcleaner.phonecache.data.model.SystemCacheCapability
import com.smartcleaner.phonecache.data.preferences.UserPreferences
import com.smartcleaner.phonecache.data.preferences.UserPreferencesRepository
import com.smartcleaner.phonecache.domain.engine.AppManagerEngine
import com.smartcleaner.phonecache.domain.engine.DeletionExecutionResult
import com.smartcleaner.phonecache.domain.engine.DeviceTelemetryEngine
import com.smartcleaner.phonecache.domain.engine.MediaAndSafScannerEngine
import com.smartcleaner.phonecache.domain.engine.SystemCacheEngine
import kotlinx.coroutines.flow.Flow

class CleanerRepository(
    private val telemetryEngine: DeviceTelemetryEngine,
    private val systemCacheEngine: SystemCacheEngine,
    private val scannerEngine: MediaAndSafScannerEngine,
    private val appManagerEngine: AppManagerEngine,
    private val historyDao: CleaningHistoryDao,
    private val prefsRepo: UserPreferencesRepository
) {
    val preferences: Flow<UserPreferences> = prefsRepo.preferences
    val history: Flow<List<CleaningHistoryEntity>> = historyDao.observeAll()
    val latestHistory: Flow<CleaningHistoryEntity?> = historyDao.observeLatest()

    fun getDeviceIdentity(): DeviceIdentity = telemetryEngine.getDeviceIdentity()
    fun getStorageStats(): StorageStats = telemetryEngine.getInternalStorageStats()
    fun getRamStats(): RamStats = telemetryEngine.getRamStats()
    fun getBatteryStats(): BatteryStats = telemetryEngine.getBatteryStats()
    fun getSystemCacheCapability(): SystemCacheCapability = systemCacheEngine.inspectCapabilities()

    fun createClearCacheIntent(): Intent? = systemCacheEngine.createClearAppCacheIntent()
    fun createManageStorageIntent(): Intent = systemCacheEngine.createManageStorageIntent()
    fun captureAvailableStorageBytes(): Long = systemCacheEngine.captureAvailableStorageBytes()
    fun verifySystemCacheDelta(preBytes: Long, ok: Boolean): Pair<Long, String> =
        systemCacheEngine.verifyStorageDelta(preBytes, ok)

    suspend fun runFullScan(safTreeUri: Uri?, onProgress: (String) -> Unit): ScanSnapshot =
        scannerEngine.scanAll(safTreeUri = safTreeUri, onProgress = onProgress)

    fun buildMediaStoreDeleteRequest(uris: List<Uri>): PendingIntent? =
        scannerEngine.buildMediaStoreDeleteRequest(uris)

    suspend fun deleteLocalAndSafItems(items: List<ScannableFileItem>): DeletionExecutionResult =
        scannerEngine.deleteSafAndAppCacheItems(items)

    suspend fun deleteEmptyFolders(folders: List<EmptyFolderItem>): Pair<Int, Int> =
        scannerEngine.deleteEmptyFolders(folders)

    suspend fun getInstalledApps(): List<InstalledAppInfo> =
        appManagerEngine.getInstalledLauncherApps()

    fun buildAppLaunchIntent(pkg: String): Intent? = appManagerEngine.buildLaunchIntent(pkg)
    fun buildAppInfoIntent(pkg: String): Intent = appManagerEngine.buildAppInfoIntent(pkg)
    fun buildAppStorageIntent(pkg: String): Intent = appManagerEngine.buildAppStorageSettingsIntent(pkg)
    fun buildAppUninstallIntent(pkg: String): Intent = appManagerEngine.buildUninstallIntent(pkg)

    suspend fun recordCleaningReport(report: CleaningReport) {
        historyDao.insert(
            CleaningHistoryEntity(
                timestampMillis = report.timestampMillis,
                filesScanned = report.totalScannedFiles,
                filesActuallyDeleted = report.totalDeletedFiles,
                actualBytesDeleted = report.actualBytesRecovered,
                category = report.category,
                status = if (report.failedOperations == 0) "Completed" else "Completed with Skips"
            )
        )
        prefsRepo.setLastCleanedAt(report.timestampMillis)
    }

    suspend fun clearHistory() = historyDao.clearAll()
    suspend fun setLanguage(code: String) = prefsRepo.setLanguage(code)
    suspend fun setDarkMode(enabled: Boolean) = prefsRepo.setDarkMode(enabled)
    suspend fun setHapticsEnabled(enabled: Boolean) = prefsRepo.setHapticsEnabled(enabled)
    suspend fun setSoundEnabled(enabled: Boolean) = prefsRepo.setSoundEnabled(enabled)
    suspend fun setSafTreeUri(uri: String?) = prefsRepo.setSafTreeUri(uri)
}
