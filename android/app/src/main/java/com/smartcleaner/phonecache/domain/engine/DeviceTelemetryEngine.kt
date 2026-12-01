package com.smartcleaner.phonecache.domain.engine

import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.Build
import android.os.Environment
import android.os.StatFs
import com.smartcleaner.phonecache.data.model.BatteryStats
import com.smartcleaner.phonecache.data.model.DeviceIdentity
import com.smartcleaner.phonecache.data.model.RamStats
import com.smartcleaner.phonecache.data.model.StorageStats

class DeviceTelemetryEngine(private val context: Context) {

    fun getDeviceIdentity(): DeviceIdentity {
        return DeviceIdentity(
            model = Build.MODEL ?: "Android Device",
            manufacturer = Build.MANUFACTURER ?: "Unknown",
            androidVersion = Build.VERSION.RELEASE ?: "12",
            sdkInt = Build.VERSION.SDK_INT
        )
    }

    fun getInternalStorageStats(): StorageStats {
        val path = Environment.getDataDirectory()
        val statFs = StatFs(path.path)
        val total = statFs.totalBytes
        val available = statFs.availableBytes
        val used = (total - available).coerceAtLeast(0L)
        return StorageStats(
            totalBytes = total,
            availableBytes = available,
            usedBytes = used
        )
    }

    fun getRamStats(): RamStats {
        val activityManager = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val memoryInfo = ActivityManager.MemoryInfo()
        activityManager.getMemoryInfo(memoryInfo)
        val total = memoryInfo.totalMem.coerceAtLeast(0L)
        val available = memoryInfo.availMem.coerceAtLeast(0L)
        val used = (total - available).coerceAtLeast(0L)
        return RamStats(
            totalBytes = total,
            availableBytes = available,
            usedBytes = used,
            lowMemory = memoryInfo.lowMemory
        )
    }

    fun getBatteryStats(): BatteryStats {
        val intent = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val level = intent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val scale = intent?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        val percentage = if (level >= 0 && scale > 0) ((level * 100f) / scale).toInt().coerceIn(0, 100) else 0

        val status = intent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
        val isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
            status == BatteryManager.BATTERY_STATUS_FULL

        val plugged = intent?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0
        val chargeSource = when (plugged) {
            BatteryManager.BATTERY_PLUGGED_AC -> "AC Adapter"
            BatteryManager.BATTERY_PLUGGED_USB -> "USB"
            BatteryManager.BATTERY_PLUGGED_WIRELESS -> "Wireless"
            else -> if (isCharging) "Charging" else "On Battery"
        }

        val tempTenths = intent?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Int.MIN_VALUE) ?: Int.MIN_VALUE
        val temperatureCelsius = if (tempTenths != Int.MIN_VALUE && tempTenths > -500) {
            tempTenths / 10f
        } else {
            null
        }

        val healthInt = intent?.getIntExtra(BatteryManager.EXTRA_HEALTH, BatteryManager.BATTERY_HEALTH_UNKNOWN)
            ?: BatteryManager.BATTERY_HEALTH_UNKNOWN
        val healthLabel = when (healthInt) {
            BatteryManager.BATTERY_HEALTH_GOOD -> "Good"
            BatteryManager.BATTERY_HEALTH_OVERHEAT -> "Overheat"
            BatteryManager.BATTERY_HEALTH_DEAD -> "Dead"
            BatteryManager.BATTERY_HEALTH_OVER_VOLTAGE -> "Over Voltage"
            BatteryManager.BATTERY_HEALTH_COLD -> "Cold"
            else -> "Unknown"
        }

        val voltageMv = intent?.getIntExtra(BatteryManager.EXTRA_VOLTAGE, 0) ?: 0

        return BatteryStats(
            percentage = percentage,
            isCharging = isCharging,
            chargeSource = chargeSource,
            temperatureCelsius = temperatureCelsius,
            healthLabel = healthLabel,
            voltageMillivolts = voltageMv
        )
    }
}
