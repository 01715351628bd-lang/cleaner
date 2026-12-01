package com.smartcleaner.phonecache.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.smartcleaner.phonecache.R
import com.smartcleaner.phonecache.data.local.CleaningHistoryEntity
import com.smartcleaner.phonecache.data.model.CacheClearStatus
import com.smartcleaner.phonecache.ui.components.AnimatedStorageRing
import com.smartcleaner.phonecache.ui.viewmodel.MainUiState
import java.text.DateFormat
import java.util.Date

@Composable
fun HomeScreen(
    uiState: MainUiState,
    latestHistory: CleaningHistoryEntity?,
    historyList: List<CleaningHistoryEntity>,
    onClearOwnCacheClick: () -> Unit,
    onRefreshClick: () -> Unit,
    onOpenOtherAppsClick: () -> Unit,
    onOpenSystemStorageClick: () -> Unit,
    onOpenSettingsHistoryClick: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Device Identity Header
        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "${uiState.deviceIdentity.manufacturer} ${uiState.deviceIdentity.model}",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold
                    )
                    Text(
                        text = "Android ${uiState.deviceIdentity.androidVersion} (API ${uiState.deviceIdentity.sdkInt}) · ${stringResource(R.string.app_edition)}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                TextButton(onClick = onRefreshClick) {
                    Text(stringResource(R.string.refresh_telemetry))
                }
            }
        }

        // Device Internal Storage Card (Total & Available Storage)
        Card(
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                AnimatedStorageRing(
                    usedRatio = uiState.storageStats.usedPercentage,
                    usedLabel = formatSize(uiState.storageStats.usedBytes),
                    totalLabel = formatSize(uiState.storageStats.totalBytes),
                    subtitle = "${formatSize(uiState.storageStats.availableBytes)} ${stringResource(R.string.free_label)}"
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    StorageMetricMiniCard(
                        label = stringResource(R.string.total_storage),
                        value = formatSize(uiState.storageStats.totalBytes),
                        modifier = Modifier.weight(1f)
                    )
                    StorageMetricMiniCard(
                        label = stringResource(R.string.available_storage),
                        value = formatSize(uiState.storageStats.availableBytes),
                        valueColor = MaterialTheme.colorScheme.secondary,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }

        // This App's Cache Size & Clear App Cache Button
        Card(
            shape = RoundedCornerShape(22.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = stringResource(R.string.own_cache_title),
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.SemiBold
                        )
                        Text(
                            text = stringResource(R.string.cache_files_count, uiState.ownAppCache.fileCount),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Text(
                        text = formatSize(uiState.ownAppCache.sizeBytes),
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.primary
                    )
                }

                Text(
                    text = stringResource(R.string.own_cache_subtitle),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )

                Button(
                    onClick = onClearOwnCacheClick,
                    enabled = !uiState.isClearingOwnCache,
                    colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                ) {
                    if (uiState.isClearingOwnCache) {
                        CircularProgressIndicator(
                            modifier = Modifier
                                .size(18.dp)
                                .padding(end = 8.dp),
                            strokeWidth = 2.dp,
                            color = MaterialTheme.colorScheme.onPrimary
                        )
                        Text(stringResource(R.string.clearing_app_cache))
                    } else {
                        Text(stringResource(R.string.clear_app_cache))
                    }
                }
            }
        }

        // Clear Status Banner + Before-and-After Storage Details (after clearing cache)
        uiState.lastCacheClearResult?.let { result ->
            val (statusTitle, statusBody, accentColor) = when (result.status) {
                CacheClearStatus.SUCCESS -> Triple(
                    stringResource(R.string.status_success_title),
                    stringResource(R.string.status_success_body, formatSize(result.actualBytesCleared), result.filesDeleted),
                    Color(0xFF10B981)
                )
                CacheClearStatus.PARTIAL_SUCCESS -> Triple(
                    stringResource(R.string.status_partial_title),
                    stringResource(R.string.status_partial_body, formatSize(result.actualBytesCleared), result.filesDeleted, result.failedFiles),
                    Color(0xFFF59E0B)
                )
                CacheClearStatus.FAILURE -> Triple(
                    stringResource(R.string.status_failure_title),
                    stringResource(R.string.status_failure_body, result.failedFiles),
                    MaterialTheme.colorScheme.error
                )
                CacheClearStatus.NOTHING_TO_CLEAR -> Triple(
                    stringResource(R.string.status_empty_title),
                    stringResource(R.string.status_empty_body),
                    MaterialTheme.colorScheme.primary
                )
            }

            Card(
                shape = RoundedCornerShape(20.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = statusTitle,
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = accentColor
                    )
                    Text(
                        text = statusBody,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    HorizontalDivider(modifier = Modifier.padding(vertical = 4.dp))
                    Text(
                        text = stringResource(R.string.before_after_title),
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold
                    )
                    Text(
                        text = stringResource(
                            R.string.app_cache_before_after,
                            formatSize(result.preCacheBytes),
                            formatSize(result.postCacheBytes)
                        ),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        text = stringResource(
                            R.string.device_free_before_after,
                            formatSize(result.preAvailableStorageBytes),
                            formatSize(result.postAvailableStorageBytes)
                        ),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        // Other Apps Cache Management Card
        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = stringResource(R.string.other_apps_title),
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
                Text(
                    text = stringResource(R.string.other_apps_explain),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )

                if (uiState.systemCacheCapability.lastOpenedAction.isNotBlank()) {
                    Text(
                        text = stringResource(
                            R.string.opened_settings_notice,
                            uiState.systemCacheCapability.lastOpenedAction
                        ) + " (${stringResource(
                            R.string.device_free_before_after,
                            formatSize(uiState.systemCacheCapability.lastPreOpenAvailableBytes),
                            formatSize(uiState.systemCacheCapability.lastPostOpenAvailableBytes)
                        )})",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.primary
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Button(
                        onClick = onOpenOtherAppsClick,
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(stringResource(R.string.browse_installed_apps))
                    }
                    OutlinedButton(
                        onClick = onOpenSystemStorageClick,
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(stringResource(R.string.open_system_storage))
                    }
                }
            }
        }

        // Last Cleaning Result Card
        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    text = stringResource(R.string.last_cleaning_result),
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold
                )
                if (latestHistory == null) {
                    Text(
                        text = stringResource(R.string.never_cleaned),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                } else {
                    val dateText = DateFormat.getDateTimeInstance().format(Date(latestHistory.timestampMillis))
                    Text(
                        text = "${formatSize(latestHistory.actualBytesDeleted)} · ${latestHistory.filesActuallyDeleted}/${latestHistory.filesScanned} · ${latestHistory.status}",
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = FontWeight.Medium,
                        color = MaterialTheme.colorScheme.secondary
                    )
                    Text(
                        text = "$dateText · ${latestHistory.category}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        // Cleaning History Summary Card on Dashboard
        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "${stringResource(R.string.cleaning_history)} (${historyList.size})",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.SemiBold
                    )
                    if (historyList.isNotEmpty()) {
                        TextButton(onClick = onOpenSettingsHistoryClick) {
                            Text(stringResource(R.string.view_all_history))
                        }
                    }
                }

                if (historyList.isEmpty()) {
                    Text(
                        text = stringResource(R.string.never_cleaned),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                } else {
                    historyList.take(3).forEachIndexed { idx, entry ->
                        if (idx > 0) HorizontalDivider()
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "${entry.category} · ${entry.status}",
                                    style = MaterialTheme.typography.bodySmall,
                                    fontWeight = FontWeight.Medium
                                )
                                Text(
                                    text = DateFormat.getDateTimeInstance().format(Date(entry.timestampMillis)),
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            Text(
                                text = formatSize(entry.actualBytesDeleted),
                                style = MaterialTheme.typography.bodySmall,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.secondary
                            )
                        }
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(12.dp))
    }
}

@Composable
private fun StorageMetricMiniCard(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
    valueColor: Color = MaterialTheme.colorScheme.onSurface
) {
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
        modifier = modifier
    ) {
        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Text(
                text = value,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = valueColor
            )
        }
    }
}

fun formatSize(bytes: Long): String {
    if (bytes <= 0L) return "0 B"
    val kb = bytes / 1024.0
    if (kb < 1024.0) return String.format("%.1f KB", kb)
    val mb = kb / 1024.0
    if (mb < 1024.0) return String.format("%.1f MB", mb)
    val gb = mb / 1024.0
    return String.format("%.2f GB", gb)
}
