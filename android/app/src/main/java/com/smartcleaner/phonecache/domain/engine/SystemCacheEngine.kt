package com.smartcleaner.phonecache.domain.engine

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.storage.StorageManager
import com.smartcleaner.phonecache.data.model.SystemCacheCapability

class SystemCacheEngine(
    private val context: Context,
    private val telemetryEngine: DeviceTelemetryEngine
) {
    fun inspectCapabilities(): SystemCacheCapability {
        val clearIntent = createClearAppCacheIntent()
        val manageIntent = createManageStorageIntent()

        val clearSupported = clearIntent != null && isIntentResolvable(clearIntent)
        val manageSupported = isIntentResolvable(manageIntent)

        return SystemCacheCapability(
            clearAppCacheSupported = clearSupported,
            manageStorageSupported = manageSupported,
            sdkInt = Build.VERSION.SDK_INT
        )
    }

    fun createClearAppCacheIntent(): Intent? {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            Intent(StorageManager.ACTION_CLEAR_APP_CACHE)
        } else {
            null
        }
    }

    fun createManageStorageIntent(): Intent {
        return Intent(StorageManager.ACTION_MANAGE_STORAGE)
    }

    fun isIntentResolvable(intent: Intent): Boolean {
        val pm = context.packageManager
        val resolved = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            pm.resolveActivity(intent, PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong()))
        } else {
            @Suppress("DEPRECATION")
            pm.resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY)
        }
        return resolved != null
    }

    fun captureAvailableStorageBytes(): Long {
        return telemetryEngine.getInternalStorageStats().availableBytes
    }

    fun verifyStorageDelta(preAvailableBytes: Long, resultOk: Boolean): Pair<Long, String> {
        val postAvailableBytes = telemetryEngine.getInternalStorageStats().availableBytes
        val reclaimed = (postAvailableBytes - preAvailableBytes).coerceAtLeast(0L)
        val message = when {
            !resultOk -> "System cache dialog cancelled by user or unavailable on this OEM ROM."
            reclaimed > 0L -> "System confirmed cache cleanup. Verified ${formatBytes(reclaimed)} free space increase."
            else -> "System dialog returned OK. No measurable internal free-space change detected."
        }
        return reclaimed to message
    }

    private fun formatBytes(bytes: Long): String {
        val mb = bytes / (1024.0 * 1024.0)
        return if (mb >= 1024.0) String.format("%.2f GB", mb / 1024.0) else String.format("%.1f MB", mb)
    }
}
