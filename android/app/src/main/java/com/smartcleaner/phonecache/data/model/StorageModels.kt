package com.smartcleaner.phonecache.data.model

import android.graphics.drawable.Drawable

data class DeviceIdentity(
    val model: String,
    val manufacturer: String,
    val androidVersion: String,
    val sdkInt: Int
)

data class StorageStats(
    val totalBytes: Long,
    val availableBytes: Long,
    val usedBytes: Long
) {
    val usedPercentage: Float
        get() = if (totalBytes > 0L) (usedBytes.toFloat() / totalBytes.toFloat()).coerceIn(0f, 1f) else 0f
}

data class RamStats(
    val totalBytes: Long,
    val availableBytes: Long,
    val usedBytes: Long,
    val lowMemory: Boolean
) {
    val usedPercentage: Float
        get() = if (totalBytes > 0L) (usedBytes.toFloat() / totalBytes.toFloat()).coerceIn(0f, 1f) else 0f
}

data class BatteryStats(
    val percentage: Int,
    val isCharging: Boolean,
    val chargeSource: String,
    val temperatureCelsius: Float?,
    val healthLabel: String,
    val voltageMillivolts: Int
)

data class AppCacheInfo(
    val sizeBytes: Long = 0L,
    val fileCount: Int = 0,
    val isMeasured: Boolean = false
)

enum class CacheClearStatus {
    SUCCESS,
    PARTIAL_SUCCESS,
    FAILURE,
    NOTHING_TO_CLEAR
}

data class AppCacheClearResult(
    val status: CacheClearStatus,
    val filesScanned: Int,
    val filesDeleted: Int,
    val failedFiles: Int,
    val actualBytesCleared: Long,
    val preCacheBytes: Long,
    val postCacheBytes: Long,
    val preAvailableStorageBytes: Long,
    val postAvailableStorageBytes: Long,
    val timestampMillis: Long
)

data class InstalledAppInfo(
    val packageName: String,
    val appName: String,
    val versionName: String,
    val isSystemApp: Boolean,
    val icon: Drawable?
)

data class SystemCacheCapability(
    val clearAppCacheSupported: Boolean,
    val manageStorageSupported: Boolean,
    val sdkInt: Int,
    val lastOpenedAction: String = "",
    val lastPreOpenAvailableBytes: Long = 0L,
    val lastPostOpenAvailableBytes: Long = 0L
)
