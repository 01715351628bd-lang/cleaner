package com.smartcleaner.phonecache.ui.viewmodel

import android.app.Application
import android.app.PendingIntent
import android.content.Intent
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.smartcleaner.phonecache.data.local.AppDatabase
import com.smartcleaner.phonecache.data.local.CleaningHistoryEntity
import com.smartcleaner.phonecache.data.model.BatteryStats
import com.smartcleaner.phonecache.data.model.CleaningReport
import com.smartcleaner.phonecache.data.model.DeviceIdentity
import com.smartcleaner.phonecache.data.model.DuplicateGroup
import com.smartcleaner.phonecache.data.model.EmptyFolderItem
import com.smartcleaner.phonecache.data.model.FileCategory
import com.smartcleaner.phonecache.data.model.InstalledAppInfo
import com.smartcleaner.phonecache.data.model.LargeFileSort
import com.smartcleaner.phonecache.data.model.RamStats
import com.smartcleaner.phonecache.data.model.ScanSnapshot
import com.smartcleaner.phonecache.data.model.ScannableFileItem
import com.smartcleaner.phonecache.data.model.StorageStats
import com.smartcleaner.phonecache.data.model.SystemCacheCapability
import com.smartcleaner.phonecache.data.preferences.UserPreferences
import com.smartcleaner.phonecache.data.preferences.UserPreferencesRepository
import com.smartcleaner.phonecache.data.repository.CleanerRepository
import com.smartcleaner.phonecache.domain.engine.AppManagerEngine
import com.smartcleaner.phonecache.domain.engine.DeviceTelemetryEngine
import com.smartcleaner.phonecache.domain.engine.MediaAndSafScannerEngine
import com.smartcleaner.phonecache.domain.engine.SystemCacheEngine
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class MainUiState(
    val deviceIdentity: DeviceIdentity = DeviceIdentity("Redmi Note 9 Pro Max", "Xiaomi", "12", 31),
    val storageStats: StorageStats = StorageStats(0L, 0L, 0L),
    val ramStats: RamStats = RamStats(0L, 0L, 0L, false),
    val batteryStats: BatteryStats = BatteryStats(0, false, "On Battery", null, "Unknown", 0),
    val systemCacheCapability: SystemCacheCapability = SystemCacheCapability(false, false, 31),
    val isScanning: Boolean = false,
    val scanStatusMessage: String = "",
    val scanSnapshot: ScanSnapshot = ScanSnapshot(),
    val largeFileCategoryFilter: FileCategory? = null,
    val largeFileSort: LargeFileSort = LargeFileSort.LARGEST_FIRST,
    val installedApps: List<InstalledAppInfo> = emptyList(),
    val isLoadingApps: Boolean = false,
    val appSearchQuery: String = "",
    val pendingConfirmationItems: List<ScannableFileItem> = emptyList(),
    val pendingConfirmationFolders: List<EmptyFolderItem> = emptyList(),
    val pendingConfirmationCategory: String = "",
    val pendingMediaStoreRequest: PendingIntent? = null,
    val pendingMediaStoreItems: List<ScannableFileItem> = emptyList(),
    val activeCleaningReport: CleaningReport? = null,
    val hasStoragePermission: Boolean = false,
    val preSystemCacheAvailableBytes: Long = 0L
)

class MainViewModel(application: Application) : AndroidViewModel(application) {

    private val telemetryEngine = DeviceTelemetryEngine(application)
    private val systemCacheEngine = SystemCacheEngine(application, telemetryEngine)
    private val scannerEngine = MediaAndSafScannerEngine(application)
    private val appManagerEngine = AppManagerEngine(application)
    private val database = AppDatabase.getInstance(application)
    private val prefsRepo = UserPreferencesRepository(application)

    private val repository = CleanerRepository(
        telemetryEngine = telemetryEngine,
        systemCacheEngine = systemCacheEngine,
        scannerEngine = scannerEngine,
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

    private var scanJob: Job? = null

    init {
        refreshTelemetry()
    }

    fun updatePermissionState(granted: Boolean) {
        _uiState.update { it.copy(hasStoragePermission = granted) }
    }

    fun refreshTelemetry() {
        _uiState.update {
            it.copy(
                deviceIdentity = repository.getDeviceIdentity(),
                storageStats = repository.getStorageStats(),
                ramStats = repository.getRamStats(),
                batteryStats = repository.getBatteryStats(),
                systemCacheCapability = repository.getSystemCacheCapability()
            )
        }
    }

    fun startScan() {
        scanJob?.cancel()
        scanJob = viewModelScope.launch {
            _uiState.update {
                it.copy(
                    isScanning = true,
                    scanStatusMessage = "Analyzing accessible storage...",
                    scanSnapshot = it.scanSnapshot.copy(scanInterrupted = false)
                )
            }
            try {
                val safUri = repository.preferences.first().safTreeUri?.let { Uri.parse(it) }
                val snapshot = repository.runFullScan(safUri) { message ->
                    _uiState.update { state -> state.copy(scanStatusMessage = message) }
                }
                _uiState.update {
                    it.copy(
                        isScanning = false,
                        scanStatusMessage = "Scan complete",
                        scanSnapshot = snapshot
                    )
                }
                refreshTelemetry()
            } catch (_: CancellationException) {
                _uiState.update {
                    it.copy(
                        isScanning = false,
                        scanStatusMessage = "Scan interrupted by user",
                        scanSnapshot = it.scanSnapshot.copy(scanInterrupted = true)
                    )
                }
            }
        }
    }

    fun cancelScan() {
        scanJob?.cancel()
    }

    fun toggleJunkSelection(itemId: String) {
        _uiState.update { state ->
            val updated = state.scanSnapshot.junkFiles.map {
                if (it.id == itemId) it.copy(isSelected = !it.isSelected) else it
            }
            state.copy(scanSnapshot = state.scanSnapshot.copy(junkFiles = updated))
        }
    }

    fun toggleDuplicateSelection(groupSha: String, itemId: String) {
        _uiState.update { state ->
            val updatedGroups = state.scanSnapshot.duplicateGroups.map { group ->
                if (group.sha256 == groupSha) {
                    group.copy(
                        items = group.items.map { item ->
                            if (item.id == itemId) item.copy(isSelected = !item.isSelected) else item
                        }
                    )
                } else {
                    group
                }
            }
            state.copy(scanSnapshot = state.scanSnapshot.copy(duplicateGroups = updatedGroups))
        }
    }

    fun toggleEmptyFolderSelection(folderId: String) {
        _uiState.update { state ->
            val updated = state.scanSnapshot.emptyFolders.map {
                if (it.id == folderId) it.copy(isSelected = !it.isSelected) else it
            }
            state.copy(scanSnapshot = state.scanSnapshot.copy(emptyFolders = updated))
        }
    }

    fun requestCleanConfirmation(items: List<ScannableFileItem>, category: String) {
        if (items.isEmpty()) return
        _uiState.update {
            it.copy(
                pendingConfirmationItems = items,
                pendingConfirmationFolders = emptyList(),
                pendingConfirmationCategory = category
            )
        }
    }

    fun requestEmptyFolderConfirmation(folders: List<EmptyFolderItem>) {
        if (folders.isEmpty()) return
        _uiState.update {
            it.copy(
                pendingConfirmationItems = emptyList(),
                pendingConfirmationFolders = folders,
                pendingConfirmationCategory = "Empty Folders"
            )
        }
    }

    fun dismissConfirmation() {
        _uiState.update {
            it.copy(
                pendingConfirmationItems = emptyList(),
                pendingConfirmationFolders = emptyList(),
                pendingConfirmationCategory = ""
            )
        }
    }

    fun executeConfirmedCleaning() {
        val items = _uiState.value.pendingConfirmationItems
        val folders = _uiState.value.pendingConfirmationFolders
        val category = _uiState.value.pendingConfirmationCategory
        dismissConfirmation()

        viewModelScope.launch {
            if (folders.isNotEmpty()) {
                val (deletedFolders, failedFolders) = repository.deleteEmptyFolders(folders)
                val report = CleaningReport(
                    totalScannedFiles = _uiState.value.scanSnapshot.totalScannedCount,
                    totalEligibleFiles = folders.size,
                    totalDeletedFiles = deletedFolders,
                    actualBytesRecovered = 0L,
                    skippedFiles = 0,
                    failedOperations = failedFolders,
                    systemCacheRequestStatus = "Not requested",
                    category = category,
                    timestampMillis = System.currentTimeMillis()
                )
                repository.recordCleaningReport(report)
                _uiState.update { it.copy(activeCleaningReport = report) }
                refreshTelemetry()
                startScan()
                return@launch
            }

            val mediaStoreItems = items.filter { !it.isSafDocument && it.contentUri.scheme == "content" }
            val directItems = items.filter { it.isSafDocument || it.contentUri.scheme == "file" }

            val directResult = repository.deleteLocalAndSafItems(directItems)

            if (mediaStoreItems.isNotEmpty()) {
                val deleteIntent = repository.buildMediaStoreDeleteRequest(mediaStoreItems.map { it.contentUri })
                if (deleteIntent != null) {
                    _uiState.update {
                        it.copy(
                            pendingMediaStoreRequest = deleteIntent,
                            pendingMediaStoreItems = mediaStoreItems
                        )
                    }
                    // Final report is recorded after system MediaStore delete sheet returns
                    return@launch
                }
            }

            val report = CleaningReport(
                totalScannedFiles = _uiState.value.scanSnapshot.totalScannedCount,
                totalEligibleFiles = items.size,
                totalDeletedFiles = directResult.deletedFiles,
                actualBytesRecovered = directResult.actualBytesDeleted,
                skippedFiles = directResult.skippedFiles + mediaStoreItems.size,
                failedOperations = directResult.failedOperations,
                systemCacheRequestStatus = "Not requested",
                category = category,
                timestampMillis = System.currentTimeMillis()
            )
            repository.recordCleaningReport(report)
            _uiState.update { it.copy(activeCleaningReport = report) }
            refreshTelemetry()
            startScan()
        }
    }

    fun onMediaStoreDeleteResult(approved: Boolean) {
        val items = _uiState.value.pendingMediaStoreItems
        _uiState.update {
            it.copy(pendingMediaStoreRequest = null, pendingMediaStoreItems = emptyList())
        }
        viewModelScope.launch {
            val deletedCount = if (approved) items.size else 0
            val recoveredBytes = if (approved) items.sumOf { it.sizeBytes } else 0L
            val skippedCount = if (approved) 0 else items.size
            val report = CleaningReport(
                totalScannedFiles = _uiState.value.scanSnapshot.totalScannedCount,
                totalEligibleFiles = items.size,
                totalDeletedFiles = deletedCount,
                actualBytesRecovered = recoveredBytes,
                skippedFiles = skippedCount,
                failedOperations = 0,
                systemCacheRequestStatus = if (approved) "User approved MediaStore deletion" else "User denied MediaStore deletion",
                category = "MediaStore Cleanup",
                timestampMillis = System.currentTimeMillis()
            )
            repository.recordCleaningReport(report)
            _uiState.update { it.copy(activeCleaningReport = report) }
            refreshTelemetry()
            startScan()
        }
    }

    fun dismissReport() {
        _uiState.update { it.copy(activeCleaningReport = null) }
    }

    fun prepareSystemCacheIntent(): Intent? {
        val preBytes = repository.captureAvailableStorageBytes()
        _uiState.update { it.copy(preSystemCacheAvailableBytes = preBytes) }
        return repository.createClearCacheIntent()
    }

    fun prepareManageStorageIntent(): Intent {
        val preBytes = repository.captureAvailableStorageBytes()
        _uiState.update { it.copy(preSystemCacheAvailableBytes = preBytes) }
        return repository.createManageStorageIntent()
    }

    fun onSystemCacheDialogReturned(resultOk: Boolean) {
        val preBytes = _uiState.value.preSystemCacheAvailableBytes
        val (reclaimed, statusMsg) = repository.verifySystemCacheDelta(preBytes, resultOk)
        _uiState.update { state ->
            state.copy(
                systemCacheCapability = state.systemCacheCapability.copy(
                    lastPreClearAvailableBytes = preBytes,
                    lastPostClearAvailableBytes = preBytes + reclaimed,
                    lastStatusMessage = statusMsg
                )
            )
        }
        refreshTelemetry()
    }

    fun setLargeFileFilter(category: FileCategory?) {
        _uiState.update { it.copy(largeFileCategoryFilter = category) }
    }

    fun setLargeFileSort(sort: LargeFileSort) {
        _uiState.update { it.copy(largeFileSort = sort) }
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

    fun buildAppLaunchIntent(pkg: String): Intent? = repository.buildAppLaunchIntent(pkg)
    fun buildAppInfoIntent(pkg: String): Intent = repository.buildAppInfoIntent(pkg)
    fun buildAppStorageIntent(pkg: String): Intent = repository.buildAppStorageIntent(pkg)
    fun buildAppUninstallIntent(pkg: String): Intent = repository.buildAppUninstallIntent(pkg)

    fun setSafTreeUri(uri: Uri?) {
        viewModelScope.launch {
            repository.setSafTreeUri(uri?.toString())
            startScan()
        }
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
