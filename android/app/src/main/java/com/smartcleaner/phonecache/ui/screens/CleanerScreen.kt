package com.smartcleaner.phonecache.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.smartcleaner.phonecache.R
import com.smartcleaner.phonecache.ui.viewmodel.MainUiState

@Composable
fun CleanerScreen(
    uiState: MainUiState,
    onInvokeClearAppCache: () -> Unit,
    onInvokeManageStorage: () -> Unit,
    onSelectSafFolder: () -> Unit,
    onToggleJunk: (String) -> Unit,
    onCleanSelectedJunk: () -> Unit,
    onToggleEmptyFolder: (String) -> Unit,
    onDeleteSelectedEmptyFolders: () -> Unit
) {
    val selectedJunk = uiState.scanSnapshot.junkFiles.filter { it.isSelected }
    val selectedFolders = uiState.scanSnapshot.emptyFolders.filter { it.isSelected }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Card(
                shape = RoundedCornerShape(20.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = stringResource(R.string.system_cache_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold
                    )
                    Text(
                        text = stringResource(R.string.system_cache_explain),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        text = "API ${uiState.systemCacheCapability.sdkInt} · ACTION_CLEAR_APP_CACHE: ${
                            if (uiState.systemCacheCapability.clearAppCacheSupported) "Supported" else "Unavailable on ROM"
                        } · ACTION_MANAGE_STORAGE: ${
                            if (uiState.systemCacheCapability.manageStorageSupported) "Supported" else "Unavailable"
                        }",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary
                    )
                    if (uiState.systemCacheCapability.lastStatusMessage.isNotBlank()) {
                        Text(
                            text = uiState.systemCacheCapability.lastStatusMessage,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.secondary
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = onInvokeClearAppCache,
                            enabled = uiState.systemCacheCapability.clearAppCacheSupported,
                            modifier = Modifier.weight(1f)
                        ) {
                            Text(stringResource(R.string.system_cache_action))
                        }
                        OutlinedButton(
                            onClick = onInvokeManageStorage,
                            enabled = uiState.systemCacheCapability.manageStorageSupported,
                            modifier = Modifier.weight(1f)
                        ) {
                            Text(stringResource(R.string.system_cache_manage_action))
                        }
                    }
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "Eligible Junk (${uiState.scanSnapshot.junkFiles.size})",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold
                    )
                    Text(
                        text = "Selected: ${formatSize(selectedJunk.sumOf { it.sizeBytes })}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = onSelectSafFolder) {
                        Text(stringResource(R.string.pick_saf_folder))
                    }
                    Button(
                        onClick = onCleanSelectedJunk,
                        enabled = selectedJunk.isNotEmpty()
                    ) {
                        Text("Clean (${selectedJunk.size})")
                    }
                }
            }
        }

        items(uiState.scanSnapshot.junkFiles, key = { it.id }) { file ->
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onToggleJunk(file.id) }
            ) {
                Row(
                    modifier = Modifier.padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Checkbox(checked = file.isSelected, onCheckedChange = { onToggleJunk(file.id) })
                    Column(modifier = Modifier.weight(1f)) {
                        Text(file.name, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
                        Text(
                            text = "${file.pathOrDisplayLocation} · ${formatSize(file.sizeBytes)}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }

        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Empty Folders (${uiState.scanSnapshot.emptyFolders.size})",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
                Button(
                    onClick = onDeleteSelectedEmptyFolders,
                    enabled = selectedFolders.isNotEmpty()
                ) {
                    Text("Remove (${selectedFolders.size})")
                }
            }
        }

        items(uiState.scanSnapshot.emptyFolders, key = { it.id }) { folder ->
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onToggleEmptyFolder(folder.id) }
            ) {
                Row(
                    modifier = Modifier.padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Checkbox(
                        checked = folder.isSelected,
                        onCheckedChange = { onToggleEmptyFolder(folder.id) }
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        Text(folder.name, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
                        Text(
                            text = folder.displayPath,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }
    }
}
