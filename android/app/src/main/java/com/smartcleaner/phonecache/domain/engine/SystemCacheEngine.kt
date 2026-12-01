package com.smartcleaner.phonecache.domain.engine

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.storage.StorageManager
import android.provider.Settings
import com.smartcleaner.phonecache.data.model.SystemCacheCapability

/**
 * Provides authorized Android system storage & cache settings intents for user-managed cleanup.
 * Never claims other apps' caches were cleared silently when Android opens a system screen.
 */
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
        val manageIntent = Intent(StorageManager.ACTION_MANAGE_STORAGE)
        if (isIntentResolvable(manageIntent)) return manageIntent
        return Intent(Settings.ACTION_INTERNAL_STORAGE_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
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
}
