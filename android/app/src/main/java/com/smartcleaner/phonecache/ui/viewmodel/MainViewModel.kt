package com.smartcleaner.phonecache.ui.viewmodel

import android.app.Application
import android.content.Intent
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.smartcleaner.phonecache.data.local.AppDatabase
import com.smartcleaner.phonecache.data.local.CleaningHistoryEntity
import com.smartcleaner.phonecache.data.model.AppCacheClearResult
import com.smartcleaner.phonecache.data.model.AppCacheInfo
import com.smartcleaner.phonecache.data.model.BatteryStats
import com.smartcleaner.phonecache.data.model.DeviceIdentity
import com.smartcleaner.phonecache.data.model.InstalledAppInfo
import com.smartcleaner.phonecache.data.model.RamStats
import com.smartcleaner.phonecache.data.model.StorageStats
import com.smartcleaner.phonecache.data.model.SystemCacheCapability
import com.smartcleaner.phonecache.data.preferences.UserPreferences
import com.smartcleaner.phonecache.data.preferences.UserPreferencesRepository
import com.smartcleaner.phonecache.data.repository.CleanerRepository
import com.smartcleaner.phonecache.domain.engine.AppCacheEngine
import com.smartcleaner.phonecache.domain.engine.AppManagerEngine
import com.smartcleaner.phonecache.domain.engine.DeviceTelemetryEngine
import com.smartcleaner.phonecache.domain.engine.SystemCacheEngine
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class MainUiState(
    val deviceIdentity: DeviceIdentity = DeviceIdentity("Redmi Note 9 Pro Max", "Xiaomi", "12", 31),
    val storageStats: StorageStats = StorageStats(0L, 0L, 0L),
    val ramStats: RamStats = RamStats(0L, 0L, 0L, false),
    val batteryStats: BatteryStats = BatteryStats(0, false, "On Battery", null, "Unknown", 0),
    val ownAppCache: AppCacheInfo = AppCacheInfo(),
    val isClearingOwnCache: Boolean = false,
    val lastCacheClearResult: AppCacheClearResult? = null,
    val systemCacheCapability: SystemCacheCapability = SystemCacheCapability(false, false, 31),
    val installedApps: List<InstalledAppInfo> = emptyList(),
    val isLoadingApps: Boolean = false,
    val appSearchQuery: String = "",
    val preSettingsAvailableBytes: Long = 0L,
    val pendingSettingsAppLabel: String? = null
)

class MainViewModel(application: Application) : AndroidViewModel(application) {

    private val telemetryEngine = DeviceTelemetryEngine(application)
    private val appCacheEngine = AppCacheEngine(application, telemetryEngine)
    private val systemCacheEngine = SystemCacheEngine(application, telemetryEngine)
    private val appManagerEngine = AppManagerEngine(application)
    private val database = AppDatabase.getInstance(application)
    private val prefsRepo = UserPreferencesRepository(application)

    private val repository = CleanerRepository(
        telemetryEngine = telemetryEngine,
        appCacheEngine = appCacheEngine,
        systemCacheEngine = systemCacheEngine,
        appManagerEngine = appManagerEngine,
        historyDao = database.cleaningHistoryDao(),
        prefsRepo = prefsRepo
    )

    val preferences: StateFlow<UserPreferences> = repository.preferences.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = UserPreferences()
    )

    val cleaningHistory: StateFlow<List<CleaningHistoryEntity>> = repository.history.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = emptyList()
    )

    val latestHistory: StateFlow<CleaningHistoryEntity?> = repository.latestHistory.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = null
    )

    private val _uiState = MutableStateFlow(MainUiState())
    val uiState: StateFlow<MainUiState> = _uiState.asStateFlow()

    init {
        refreshDashboard()
    }

    fun refreshDashboard() {
        viewModelScope.launch {
            val ownCache = repository.inspectOwnAppCache()
            _uiState.update {
                it.copy(
                    deviceIdentity = repository.getDeviceIdentity(),
                    storageStats = repository.getStorageStats(),
                    ramStats = repository.getRamStats(),
                    batteryStats = repository.getBatteryStats(),
                    ownAppCache = ownCache,
                    systemCacheCapability = repository.getSystemCacheCapability()
                )
            }
        }
    }

    fun clearOwnAppCache() {
        if (_uiState.value.isClearingOwnCache) return
        viewModelScope.launch {
            _uiState.update { it.copy(isClearingOwnCache = true) }
            val result = repository.clearOwnAppCache()
            val updatedCache = repository.inspectOwnAppCache()
            _uiState.update {
                it.copy(
                    isClearingOwnCache = false,
                    ownAppCache = updatedCache,
                    lastCacheClearResult = result,
                    storageStats = repository.getStorageStats(),
                    ramStats = repository.getRamStats(),
                    batteryStats = repository.getBatteryStats()
                )
            }
        }
    }

    fun prepareSystemStorageSettingsIntent(label: String): Intent {
        val preBytes = repository.captureAvailableStorageBytes()
        _uiState.update {
            it.copy(
                preSettingsAvailableBytes = preBytes,
                pendingSettingsAppLabel = label
            )
        }
        return repository.createManageStorageIntent()
    }

    fun prepareAppInfoIntent(pkg: String, appLabel: String): Intent {
        val preBytes = repository.captureAvailableStorageBytes()
        _uiState.update {
            it.copy(
                preSettingsAvailableBytes = preBytes,
                pendingSettingsAppLabel = appLabel
            )
        }
        return repository.buildAppInfoIntent(pkg)
    }

    fun prepareAppStorageIntent(pkg: String, appLabel: String): Intent {
        val preBytes = repository.captureAvailableStorageBytes()
        _uiState.update {
            it.copy(
                preSettingsAvailableBytes = preBytes,
                pendingSettingsAppLabel = appLabel
            )
        }
        return repository.buildAppStorageIntent(pkg)
    }

    fun onReturnedFromExternalSettings() {
        val preBytes = _uiState.value.preSettingsAvailableBytes
        val appLabel = _uiState.value.pendingSettingsAppLabel ?: return
        val postBytes = repository.captureAvailableStorageBytes()
        _uiState.update { state ->
            state.copy(
                pendingSettingsAppLabel = null,
                storageStats = repository.getStorageStats(),
                systemCacheCapability = state.systemCacheCapability.copy(
                    lastOpenedAction = appLabel,
                    lastPreOpenAvailableBytes = preBytes,
                    lastPostOpenAvailableBytes = postBytes
                )
            )
        }
    }

    fun loadInstalledApps() {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoadingApps = true) }
            val apps = repository.getInstalledApps()
            _uiState.update { it.copy(installedApps = apps, isLoadingApps = false) }
        }
    }

    fun updateAppSearchQuery(query: String) {
        _uiState.update { it.copy(appSearchQuery = query) }
    }

    fun setLanguage(code: String) {
        viewModelScope.launch { repository.setLanguage(code) }
    }

    fun setDarkMode(enabled: Boolean) {
        viewModelScope.launch { repository.setDarkMode(enabled) }
    }

    fun setHapticsEnabled(enabled: Boolean) {
        viewModelScope.launch { repository.setHapticsEnabled(enabled) }
    }

    fun setSoundEnabled(enabled: Boolean) {
        viewModelScope.launch { repository.setSoundEnabled(enabled) }
    }

    fun clearHistory() {
        viewModelScope.launch { repository.clearHistory() }
    }
}
