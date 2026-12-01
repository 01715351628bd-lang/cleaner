package com.smartcleaner.phonecache

import android.content.ActivityNotFoundException
import android.content.Intent
import android.os.Bundle
import android.view.SoundEffectConstants
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.app.AppCompatDelegate
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Apps
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.res.stringResource
import androidx.core.os.LocaleListCompat
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.smartcleaner.phonecache.ui.screens.AppsScreen
import com.smartcleaner.phonecache.ui.screens.HomeScreen
import com.smartcleaner.phonecache.ui.screens.SettingsScreen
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
            val view = LocalView.current

            fun triggerFeedback() {
                if (prefs.hapticsEnabled) {
                    haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                }
                if (prefs.soundEnabled) {
                    view.playSoundEffect(SoundEffectConstants.CLICK)
                }
            }

            val externalSettingsLauncher = rememberLauncherForActivityResult(
                ActivityResultContracts.StartActivityForResult()
            ) {
                viewModel.onReturnedFromExternalSettings()
            }

            fun launchSettingsSafely(intent: Intent, errorMessage: String) {
                try {
                    externalSettingsLauncher.launch(intent)
                } catch (_: ActivityNotFoundException) {
                    viewModel.onReturnedFromExternalSettings()
                    Toast.makeText(context, errorMessage, Toast.LENGTH_SHORT).show()
                } catch (_: SecurityException) {
                    viewModel.onReturnedFromExternalSettings()
                    Toast.makeText(context, errorMessage, Toast.LENGTH_SHORT).show()
                }
            }

            LaunchedEffect(Unit) {
                viewModel.refreshDashboard()
                viewModel.loadInstalledApps()
            }

            LaunchedEffect(prefs.languageCode) {
                val currentTags = AppCompatDelegate.getApplicationLocales().toLanguageTags()
                val effectiveCurrent = currentTags.ifBlank { "en" }
                if (!effectiveCurrent.startsWith(prefs.languageCode)) {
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
                                historyList = history,
                                onClearOwnCacheClick = {
                                    triggerFeedback()
                                    viewModel.clearOwnAppCache()
                                },
                                onRefreshClick = {
                                    triggerFeedback()
                                    viewModel.refreshDashboard()
                                },
                                onOpenOtherAppsClick = {
                                    triggerFeedback()
                                    navController.navigate("apps") { launchSingleTop = true }
                                },
                                onOpenSystemStorageClick = {
                                    triggerFeedback()
                                    val label = context.getString(R.string.open_system_storage)
                                    val intent = viewModel.prepareSystemStorageSettingsIntent(label)
                                    launchSettingsSafely(intent, "Android storage settings unavailable")
                                },
                                onOpenSettingsHistoryClick = {
                                    triggerFeedback()
                                    navController.navigate("settings") { launchSingleTop = true }
                                }
                            )
                        }

                        composable("apps") {
                            AppsScreen(
                                uiState = uiState,
                                onSearchChange = { viewModel.updateAppSearchQuery(it) },
                                onOpenAppInfo = { pkg, appLabel ->
                                    triggerFeedback()
                                    launchSettingsSafely(
                                        viewModel.prepareAppInfoIntent(pkg, appLabel),
                                        "App info screen unavailable"
                                    )
                                },
                                onOpenAppStorage = { pkg, appLabel ->
                                    triggerFeedback()
                                    launchSettingsSafely(
                                        viewModel.prepareAppStorageIntent(pkg, appLabel),
                                        "Storage settings unavailable"
                                    )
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
            }
        }
    }
}
