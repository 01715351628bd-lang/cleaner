package com.smartcleaner.phonecache

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.app.AppCompatDelegate
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Apps
import androidx.compose.material.icons.filled.CleaningServices
import androidx.compose.material.icons.filled.Folder
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.core.content.ContextCompat
import androidx.core.os.LocaleListCompat
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.smartcleaner.phonecache.ui.screens.AppsScreen
import com.smartcleaner.phonecache.ui.screens.CleanerScreen
import com.smartcleaner.phonecache.ui.screens.HomeScreen
import com.smartcleaner.phonecache.ui.screens.SettingsScreen
import com.smartcleaner.phonecache.ui.screens.StorageScreen
import com.smartcleaner.phonecache.ui.screens.formatSize
import com.smartcleaner.phonecache.ui.theme.PhoneCacheRemoverTheme
import com.smartcleaner.phonecache.ui.viewmodel.MainViewModel

class MainActivity : AppCompatActivity() {

    private val viewModel: MainViewModel by viewModels()

    @OptIn(ExperimentalMaterial3Api::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContent {
            val uiState by viewModel.uiState.collectAsState()
            val prefs by viewModel.preferences.collectAsState()
            val history by viewModel.cleaningHistory.collectAsState()
            val latestHistory by viewModel.latestHistory.collectAsState()
            val context = LocalContext.current
            val haptics = LocalHapticFeedback.current

            val requiredPermissions = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                arrayOf(
                    Manifest.permission.READ_MEDIA_IMAGES,
                    Manifest.permission.READ_MEDIA_VIDEO,
                    Manifest.permission.READ_MEDIA_AUDIO
                )
            } else {
                arrayOf(Manifest.permission.READ_EXTERNAL_STORAGE)
            }

            val permissionLauncher = rememberLauncherForActivityResult(
                ActivityResultContracts.RequestMultiplePermissions()
            ) { results ->
                val granted = results.values.any { it }
                viewModel.updatePermissionState(granted)
                if (granted) viewModel.startScan()
            }

            val safTreeLauncher = rememberLauncherForActivityResult(
                ActivityResultContracts.OpenDocumentTree()
            ) { uri ->
                if (uri != null) {
                    val flags = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                    try {
                        contentResolver.takePersistableUriPermission(uri, flags)
                    } catch (_: SecurityException) {
                    }
                    viewModel.setSafTreeUri(uri)
                }
            }

            val systemCacheLauncher = rememberLauncherForActivityResult(
                ActivityResultContracts.StartActivityForResult()
            ) { result ->
                viewModel.onSystemCacheDialogReturned(result.resultCode == Activity.RESULT_OK)
            }

            val mediaStoreDeleteLauncher = rememberLauncherForActivityResult(
                ActivityResultContracts.StartIntentSenderForResult()
            ) { result ->
                viewModel.onMediaStoreDeleteResult(result.resultCode == Activity.RESULT_OK)
            }

            LaunchedEffect(Unit) {
                val hasPerm = requiredPermissions.any {
                    ContextCompat.checkSelfPermission(context, it) == PackageManager.PERMISSION_GRANTED
                }
                viewModel.updatePermissionState(hasPerm)
                viewModel.loadInstalledApps()
                viewModel.startScan()
            }

            LaunchedEffect(uiState.pendingMediaStoreRequest) {
                uiState.pendingMediaStoreRequest?.let { pendingIntent ->
                    mediaStoreDeleteLauncher.launch(
                        IntentSenderRequest.Builder(pendingIntent.intentSender).build()
                    )
                }
            }

            LaunchedEffect(prefs.languageCode) {
                val currentTags = AppCompatDelegate.getApplicationLocales().toLanguageTags()
                if (currentTags != prefs.languageCode) {
                    AppCompatDelegate.setApplicationLocales(LocaleListCompat.forLanguageTags(prefs.languageCode))
                }
            }

            PhoneCacheRemoverTheme(darkTheme = prefs.darkMode) {
                val navController = rememberNavController()
                val backStackEntry by navController.currentBackStackEntryAsState()
                val currentRoute = backStackEntry?.destination?.route ?: "home"

                Scaffold(
                    topBar = {
                        TopAppBar(
                            title = { Text(stringResource(R.string.app_name)) }
                        )
                    },
                    bottomBar = {
                        NavigationBar {
                            NavigationBarItem(
                                selected = currentRoute == "home",
                                onClick = { navController.navigate("home") { launchSingleTop = true } },
                                icon = { Icon(Icons.Default.Home, contentDescription = null) },
                                label = { Text(stringResource(R.string.nav_home)) }
                            )
                            NavigationBarItem(
                                selected = currentRoute == "cleaner",
                                onClick = { navController.navigate("cleaner") { launchSingleTop = true } },
                                icon = { Icon(Icons.Default.CleaningServices, contentDescription = null) },
                                label = { Text(stringResource(R.string.nav_cleaner)) }
                            )
                            NavigationBarItem(
                                selected = currentRoute == "storage",
                                onClick = { navController.navigate("storage") { launchSingleTop = true } },
                                icon = { Icon(Icons.Default.Folder, contentDescription = null) },
                                label = { Text(stringResource(R.string.nav_storage)) }
                            )
                            NavigationBarItem(
                                selected = currentRoute == "apps",
                                onClick = { navController.navigate("apps") { launchSingleTop = true } },
                                icon = { Icon(Icons.Default.Apps, contentDescription = null) },
                                label = { Text(stringResource(R.string.nav_apps)) }
                            )
                            NavigationBarItem(
                                selected = currentRoute == "settings",
                                onClick = { navController.navigate("settings") { launchSingleTop = true } },
                                icon = { Icon(Icons.Default.Settings, contentDescription = null) },
                                label = { Text(stringResource(R.string.nav_settings)) }
                            )
                        }
                    }
                ) { innerPadding ->
                    NavHost(
                        navController = navController,
                        startDestination = "home",
                        modifier = Modifier.padding(innerPadding)
                    ) {
                        composable("home") {
                            HomeScreen(
                                uiState = uiState,
                                latestHistory = latestHistory,
                                onScanClick = {
                                    if (prefs.hapticsEnabled) haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                                    viewModel.startScan()
                                },
                                onCancelScanClick = { viewModel.cancelScan() },
                                onOneTapCleanClick = {
                                    if (prefs.hapticsEnabled) haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                                    val eligible = uiState.scanSnapshot.junkFiles
                                    if (eligible.isNotEmpty()) {
                                        viewModel.requestCleanConfirmation(eligible, "One Tap Clean")
                                    } else {
                                        navController.navigate("cleaner")
                                    }
                                },
                                onRequestPermissionClick = { permissionLauncher.launch(requiredPermissions) },
                                onDismissReport = { viewModel.dismissReport() }
                            )
                        }

                        composable("cleaner") {
                            CleanerScreen(
                                uiState = uiState,
                                onInvokeClearAppCache = {
                                    viewModel.prepareSystemCacheIntent()?.let { systemCacheLauncher.launch(it) }
                                },
                                onInvokeManageStorage = {
                                    systemCacheLauncher.launch(viewModel.prepareManageStorageIntent())
                                },
                                onSelectSafFolder = { safTreeLauncher.launch(null) },
                                onToggleJunk = { viewModel.toggleJunkSelection(it) },
                                onCleanSelectedJunk = {
                                    val selected = uiState.scanSnapshot.junkFiles.filter { it.isSelected }
                                    viewModel.requestCleanConfirmation(selected, "Junk File Cleaner")
                                },
                                onToggleEmptyFolder = { viewModel.toggleEmptyFolderSelection(it) },
                                onDeleteSelectedEmptyFolders = {
                                    val selected = uiState.scanSnapshot.emptyFolders.filter { it.isSelected }
                                    viewModel.requestEmptyFolderConfirmation(selected)
                                }
                            )
                        }

                        composable("storage") {
                            StorageScreen(
                                uiState = uiState,
                                onToggleDuplicate = { sha, id -> viewModel.toggleDuplicateSelection(sha, id) },
                                onDeleteSelectedDuplicates = { items ->
                                    viewModel.requestCleanConfirmation(items, "Duplicate Removal")
                                },
                                onSelectCategoryFilter = { viewModel.setLargeFileFilter(it) },
                                onSelectSort = { viewModel.setLargeFileSort(it) },
                                onRequestDeleteLargeFile = { item ->
                                    viewModel.requestCleanConfirmation(listOf(item), "Large File Cleanup")
                                }
                            )
                        }

                        composable("apps") {
                            AppsScreen(
                                uiState = uiState,
                                onSearchChange = { viewModel.updateAppSearchQuery(it) },
                                onLaunchApp = { pkg ->
                                    viewModel.buildAppLaunchIntent(pkg)?.let { startActivity(it) }
                                },
                                onOpenAppInfo = { pkg ->
                                    startActivity(viewModel.buildAppInfoIntent(pkg))
                                },
                                onOpenAppStorage = { pkg ->
                                    startActivity(viewModel.buildAppStorageIntent(pkg))
                                },
                                onUninstallApp = { pkg ->
                                    startActivity(viewModel.buildAppUninstallIntent(pkg))
                                }
                            )
                        }

                        composable("settings") {
                            SettingsScreen(
                                preferences = prefs,
                                history = history,
                                onLanguageChange = { viewModel.setLanguage(it) },
                                onDarkModeChange = { viewModel.setDarkMode(it) },
                                onHapticsChange = { viewModel.setHapticsEnabled(it) },
                                onSoundChange = { viewModel.setSoundEnabled(it) },
                                onClearHistory = { viewModel.clearHistory() }
                            )
                        }
                    }
                }

                if (uiState.pendingConfirmationItems.isNotEmpty() || uiState.pendingConfirmationFolders.isNotEmpty()) {
                    val itemCount = uiState.pendingConfirmationItems.size + uiState.pendingConfirmationFolders.size
                    val bytes = uiState.pendingConfirmationItems.sumOf { it.sizeBytes }
                    AlertDialog(
                        onDismissRequest = { viewModel.dismissConfirmation() },
                        title = { Text(stringResource(R.string.confirm_clean)) },
                        text = {
                            Text(
                                "You are about to permanently delete $itemCount user-selected item(s)" +
                                    if (bytes > 0L) " (${formatSize(bytes)})." else "."
                            )
                        },
                        confirmButton = {
                            TextButton(onClick = { viewModel.executeConfirmedCleaning() }) {
                                Text("Delete")
                            }
                        },
                        dismissButton = {
                            TextButton(onClick = { viewModel.dismissConfirmation() }) {
                                Text("Cancel")
                            }
                        }
                    )
                }
            }
        }
    }
}
