package com.smartcleaner.phonecache.data.repository

import android.content.Intent
import com.smartcleaner.phonecache.data.local.CleaningHistoryDao
import com.smartcleaner.phonecache.data.local.CleaningHistoryEntity
import com.smartcleaner.phonecache.data.model.AppCacheClearResult
import com.smartcleaner.phonecache.data.model.AppCacheInfo
import com.smartcleaner.phonecache.data.model.BatteryStats
import com.smartcleaner.phonecache.data.model.CacheClearStatus
import com.smartcleaner.phonecache.data.model.DeviceIdentity
import com.smartcleaner.phonecache.data.model.InstalledAppInfo
import com.smartcleaner.phonecache.data.model.RamStats
import com.smartcleaner.phonecache.data.model.StorageStats
import com.smartcleaner.phonecache.data.model.SystemCacheCapability
import com.smartcleaner.phonecache.data.preferences.UserPreferences
import com.smartcleaner.phonecache.data.preferences.UserPreferencesRepository
import com.smartcleaner.phonecache.domain.engine.AppCacheEngine
import com.smartcleaner.phonecache.domain.engine.AppManagerEngine
import com.smartcleaner.phonecache.domain.engine.DeviceTelemetryEngine
import com.smartcleaner.phonecache.domain.engine.SystemCacheEngine
import kotlinx.coroutines.flow.Flow

class CleanerRepository(
    private val telemetryEngine: DeviceTelemetryEngine,
    private val appCacheEngine: AppCacheEngine,
    private val systemCacheEngine: SystemCacheEngine,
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

    suspend fun inspectOwnAppCache(): AppCacheInfo = appCacheEngine.inspectOwnCache()

    suspend fun clearOwnAppCache(): AppCacheClearResult {
        val result = appCacheEngine.clearOwnCache()
        val statusLabel = when (result.status) {
            CacheClearStatus.SUCCESS -> "Success"
            CacheClearStatus.PARTIAL_SUCCESS -> "Partial Success"
            CacheClearStatus.FAILURE -> "Failure"
            CacheClearStatus.NOTHING_TO_CLEAR -> "Already Clean"
        }
        historyDao.insert(
            CleaningHistoryEntity(
                timestampMillis = result.timestampMillis,
                filesScanned = result.filesScanned,
                filesActuallyDeleted = result.filesDeleted,
                actualBytesDeleted = result.actualBytesCleared,
                category = "App Cache",
                status = statusLabel
            )
        )
        if (result.status == CacheClearStatus.SUCCESS || result.status == CacheClearStatus.PARTIAL_SUCCESS) {
            prefsRepo.setLastCleanedAt(result.timestampMillis)
        }
        return result
    }

    fun createClearCacheIntent(): Intent? = systemCacheEngine.createClearAppCacheIntent()
    fun createManageStorageIntent(): Intent = systemCacheEngine.createManageStorageIntent()
    fun captureAvailableStorageBytes(): Long = systemCacheEngine.captureAvailableStorageBytes()

    suspend fun getInstalledApps(): List<InstalledAppInfo> =
        appManagerEngine.getInstalledLauncherApps()

    fun buildAppInfoIntent(pkg: String): Intent = appManagerEngine.buildAppInfoIntent(pkg)
    fun buildAppStorageIntent(pkg: String): Intent = appManagerEngine.buildAppStorageSettingsIntent(pkg)

    suspend fun clearHistory() = historyDao.clearAll()
    suspend fun setLanguage(code: String) = prefsRepo.setLanguage(code)
    suspend fun setDarkMode(enabled: Boolean) = prefsRepo.setDarkMode(enabled)
    suspend fun setHapticsEnabled(enabled: Boolean) = prefsRepo.setHapticsEnabled(enabled)
    suspend fun setSoundEnabled(enabled: Boolean) = prefsRepo.setSoundEnabled(enabled)
}
