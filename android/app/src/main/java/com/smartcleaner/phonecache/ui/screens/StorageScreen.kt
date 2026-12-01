package com.smartcleaner.phonecache.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.smartcleaner.phonecache.data.model.FileCategory
import com.smartcleaner.phonecache.data.model.LargeFileSort
import com.smartcleaner.phonecache.data.model.ScannableFileItem
import com.smartcleaner.phonecache.ui.viewmodel.MainUiState

@Composable
fun StorageScreen(
    uiState: MainUiState,
    onToggleDuplicate: (String, String) -> Unit,
    onDeleteSelectedDuplicates: (List<ScannableFileItem>) -> Unit,
    onSelectCategoryFilter: (FileCategory?) -> Unit,
    onSelectSort: (LargeFileSort) -> Unit,
    onRequestDeleteLargeFile: (ScannableFileItem) -> Unit
) {
    var selectedTab by remember { mutableIntStateOf(0) }

    Column(modifier = Modifier.fillMaxSize()) {
        TabRow(selectedTabIndex = selectedTab) {
            Tab(
                selected = selectedTab == 0,
                onClick = { selectedTab = 0 },
                text = { Text("Duplicates (${uiState.scanSnapshot.duplicateGroups.size})") }
            )
            Tab(
                selected = selectedTab == 1,
                onClick = { selectedTab = 1 },
                text = { Text("Large Files (${uiState.scanSnapshot.largeFiles.size})") }
            )
        }

        if (selectedTab == 0) {
            val selectedDuplicates = uiState.scanSnapshot.duplicateGroups
                .flatMap { it.items }
                .filter { it.isSelected }

            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("SHA-256 Verified Duplicates", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                            Text(
                                "1 copy kept unselected by default",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Button(
                            onClick = { onDeleteSelectedDuplicates(selectedDuplicates) },
                            enabled = selectedDuplicates.isNotEmpty()
                        ) {
                            Text("Delete (${selectedDuplicates.size})")
                        }
                    }
                }

                items(uiState.scanSnapshot.duplicateGroups, key = { it.sha256 }) { group ->
                    Card(
                        shape = RoundedCornerShape(20.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(
                                text = "${group.category.name} · ${formatSize(group.fileSizeBytes)} each · ${group.items.size} copies",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.primary
                            )
                            Text(
                                text = "SHA-256: ${group.sha256.take(16)}...",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            group.items.forEachIndexed { index, item ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clickable { onToggleDuplicate(group.sha256, item.id) },
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Checkbox(
                                        checked = item.isSelected,
                                        onCheckedChange = { onToggleDuplicate(group.sha256, item.id) }
                                    )
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = if (index == 0) "${item.name} (Original)" else item.name,
                                            style = MaterialTheme.typography.bodyMedium
                                        )
                                        Text(
                                            text = item.pathOrDisplayLocation,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        } else {
            val filtered = uiState.scanSnapshot.largeFiles
                .filter { uiState.largeFileCategoryFilter == null || it.category == uiState.largeFileCategoryFilter }
                .let { list ->
                    when (uiState.largeFileSort) {
                        LargeFileSort.LARGEST_FIRST -> list.sortedByDescending { it.sizeBytes }
                        LargeFileSort.SMALLEST_FIRST -> list.sortedBy { it.sizeBytes }
                        LargeFileSort.NEWEST -> list.sortedByDescending { it.lastModifiedMillis }
                        LargeFileSort.OLDEST -> list.sortedBy { it.lastModifiedMillis }
                    }
                }

            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                item {
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        FilterChip(
                            selected = uiState.largeFileCategoryFilter == null,
                            onClick = { onSelectCategoryFilter(null) },
                            label = { Text("All") }
                        )
                        listOf(
                            FileCategory.VIDEO,
                            FileCategory.IMAGE,
                            FileCategory.AUDIO,
                            FileCategory.DOCUMENT,
                            FileCategory.OTHER
                        ).forEach { category ->
                            FilterChip(
                                selected = uiState.largeFileCategoryFilter == category,
                                onClick = { onSelectCategoryFilter(category) },
                                label = { Text(category.name.lowercase().replaceFirstChar { it.uppercase() }) }
                            )
                        }
                    }
                }

                item {
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        LargeFileSort.entries.forEach { sort ->
                            FilterChip(
                                selected = uiState.largeFileSort == sort,
                                onClick = { onSelectSort(sort) },
                                label = { Text(sort.name.replace('_', ' ')) }
                            )
                        }
                    }
                }

                items(filtered, key = { it.id }) { file ->
                    Card(
                        shape = RoundedCornerShape(16.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(file.name, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
                                Text(
                                    text = "${formatSize(file.sizeBytes)} · ${file.pathOrDisplayLocation}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            Button(onClick = { onRequestDeleteLargeFile(file) }) {
                                Text("Review")
                            }
                        }
                    }
                }
            }
        }
    }
}
