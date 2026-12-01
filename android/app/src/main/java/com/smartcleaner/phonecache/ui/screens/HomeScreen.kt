package com.smartcleaner.phonecache.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.smartcleaner.phonecache.R
import com.smartcleaner.phonecache.data.local.CleaningHistoryEntity
import com.smartcleaner.phonecache.ui.components.AnimatedStorageRing
import com.smartcleaner.phonecache.ui.viewmodel.MainUiState
import java.text.DateFormat
import java.util.Date

@Composable
fun HomeScreen(
    uiState: MainUiState,
    latestHistory: CleaningHistoryEntity?,
    onScanClick: () -> Unit,
    onCancelScanClick: () -> Unit,
    onOneTapCleanClick: () -> Unit,
    onRequestPermissionClick: () -> Unit,
    onDismissReport: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Device Header Summary
        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = "${uiState.deviceIdentity.manufacturer} ${uiState.deviceIdentity.model}",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
                Text(
                    text = "Android ${uiState.deviceIdentity.androidVersion} (API ${uiState.deviceIdentity.sdkInt}) · Rootless",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        if (!uiState.hasStoragePermission) {
            Card(
                shape = RoundedCornerShape(20.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = stringResource(R.string.permission_required),
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.SemiBold
                    )
                    Text(
                        text = stringResource(R.string.permission_rationale),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Button(onClick = onRequestPermissionClick) {
                        Text(stringResource(R.string.grant_permission))
                    }
                }
            }
        }

        // Storage Indicator + One Tap Clean CTA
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
                    subtitle = "${formatSize(uiState.storageStats.availableBytes)} free"
                )

                if (uiState.isScanning) {
                    LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                    Text(
                        text = uiState.scanStatusMessage,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    OutlinedButton(onClick = onCancelScanClick, modifier = Modifier.fillMaxWidth()) {
                        Text(stringResource(R.string.cancel_scan))
                    }
                } else {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        OutlinedButton(
                            onClick = onScanClick,
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                        ) {
                            Text(stringResource(R.string.scan_storage))
                        }
                        Button(
                            onClick = onOneTapCleanClick,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = MaterialTheme.colorScheme.primary
                            ),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                        ) {
                            Text(stringResource(R.string.one_tap_clean))
                        }
                    }
                }
            }
        }

        // Scan Telemetry Row
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            StatCard(
                title = "Detected Junk",
                value = formatSize(uiState.scanSnapshot.estimatedRemovableBytes),
                subtitle = "${uiState.scanSnapshot.junkFiles.size} eligible",
                modifier = Modifier.weight(1f)
            )
            StatCard(
                title = "Scanned Files",
                value = "${uiState.scanSnapshot.totalScannedCount}",
                subtitle = "${uiState.scanSnapshot.duplicateGroups.size} dup groups",
                modifier = Modifier.weight(1f)
            )
        }

        // RAM & Battery Telemetry Cards
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            StatCard(
                title = stringResource(R.string.ram_monitor),
                value = "${(uiState.ramStats.usedPercentage * 100).toInt()}% used",
                subtitle = "${formatSize(uiState.ramStats.availableBytes)} / ${formatSize(uiState.ramStats.totalBytes)} free",
                modifier = Modifier.weight(1f)
            )
            StatCard(
                title = stringResource(R.string.battery_monitor),
                value = "${uiState.batteryStats.percentage}%",
                subtitle = buildString {
                    append(uiState.batteryStats.chargeSource)
                    uiState.batteryStats.temperatureCelsius?.let { append(" · ${it}°C") }
                },
                modifier = Modifier.weight(1f)
            )
        }

        // Last Cleaning Report
        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    text = "Last Cleaning Report",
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
                        text = "${formatSize(latestHistory.actualBytesDeleted)} recovered · ${latestHistory.filesActuallyDeleted} files deleted",
                        style = MaterialTheme.typography.bodyMedium,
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
        Spacer(modifier = Modifier.height(12.dp))
    }

    uiState.activeCleaningReport?.let { report ->
        AlertDialog(
            onDismissRequest = onDismissReport,
            title = { Text("Smart Cleaning Report") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Scanned files: ${report.totalScannedFiles}")
                    Text("Eligible files: ${report.totalEligibleFiles}")
                    Text("Deleted files: ${report.totalDeletedFiles}")
                    Text("Actual recovered: ${formatSize(report.actualBytesRecovered)}")
                    Text("Skipped files: ${report.skippedFiles}")
                    Text("Failed operations: ${report.failedOperations}")
                    Text("System cache status: ${report.systemCacheRequestStatus}")
                }
            },
            confirmButton = {
                TextButton(onClick = onDismissReport) { Text("Done") }
            }
        )
    }
}

@Composable
private fun StatCard(
    title: String,
    value: String,
    subtitle: String,
    modifier: Modifier = Modifier
) {
    Card(
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        modifier = modifier
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
                text = title,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Text(
                text = value,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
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
