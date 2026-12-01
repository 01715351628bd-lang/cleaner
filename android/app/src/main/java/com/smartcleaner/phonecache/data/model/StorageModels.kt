package com.smartcleaner.phonecache.data.model

import android.graphics.drawable.Drawable
import android.net.Uri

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

enum class FileCategory {
    TEMP_JUNK,
    OLD_DOWNLOAD,
    LEFTOVER_FILE,
    EMPTY_FOLDER,
    IMAGE,
    VIDEO,
    AUDIO,
    DOCUMENT,
    OTHER
}

enum class LargeFileSort {
    LARGEST_FIRST,
    SMALLEST_FIRST,
    NEWEST,
    OLDEST
}

data class ScannableFileItem(
    val id: String,
    val name: String,
    val pathOrDisplayLocation: String,
    val sizeBytes: Long,
    val lastModifiedMillis: Long,
    val mimeType: String,
    val category: FileCategory,
    val contentUri: Uri,
    val isSafDocument: Boolean,
    val isSelected: Boolean = false
)

data class DuplicateGroup(
    val sha256: String,
    val fileSizeBytes: Long,
    val category: FileCategory,
    val items: List<ScannableFileItem>
)

data class EmptyFolderItem(
    val id: String,
    val name: String,
    val displayPath: String,
    val documentUri: Uri,
    val isSelected: Boolean = false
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
    val lastPreClearAvailableBytes: Long = 0L,
    val lastPostClearAvailableBytes: Long = 0L,
    val lastStatusMessage: String = ""
)

data class CleaningReport(
    val totalScannedFiles: Int,
    val totalEligibleFiles: Int,
    val totalDeletedFiles: Int,
    val actualBytesRecovered: Long,
    val skippedFiles: Int,
    val failedOperations: Int,
    val systemCacheRequestStatus: String,
    val category: String,
    val timestampMillis: Long
)

data class ScanSnapshot(
    val junkFiles: List<ScannableFileItem> = emptyList(),
    val duplicateGroups: List<DuplicateGroup> = emptyList(),
    val largeFiles: List<ScannableFileItem> = emptyList(),
    val emptyFolders: List<EmptyFolderItem> = emptyList(),
    val totalScannedCount: Int = 0,
    val estimatedRemovableBytes: Long = 0L,
    val scanInterrupted: Boolean = false
)
