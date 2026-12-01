package com.smartcleaner.phonecache.ui.screens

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
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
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
fun AppsScreen(
    uiState: MainUiState,
    onSearchChange: (String) -> Unit,
    onOpenAppInfo: (String, String) -> Unit,
    onOpenAppStorage: (String, String) -> Unit
) {
    val filteredApps = uiState.installedApps.filter {
        uiState.appSearchQuery.isBlank() ||
            it.appName.contains(uiState.appSearchQuery, ignoreCase = true) ||
            it.packageName.contains(uiState.appSearchQuery, ignoreCase = true)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Card(
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    text = stringResource(R.string.other_apps_title),
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold
                )
                Text(
                    text = stringResource(R.string.other_apps_explain),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        OutlinedTextField(
            value = uiState.appSearchQuery,
            onValueChange = onSearchChange,
            label = { Text(stringResource(R.string.search_apps_label)) },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
        )

        if (uiState.isLoadingApps) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.Center
            ) {
                CircularProgressIndicator()
            }
        }

        LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            items(filteredApps, key = { it.packageName }) { app ->
                Card(
                    shape = RoundedCornerShape(18.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Column {
                            Text(
                                text = app.appName,
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.SemiBold
                            )
                            Text(
                                text = "${app.packageName} · v${app.versionName} · " +
                                    if (app.isSystemApp) stringResource(R.string.system_app_badge)
                                    else stringResource(R.string.user_app_badge),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Button(
                                onClick = { onOpenAppStorage(app.packageName, app.appName) },
                                modifier = Modifier.weight(1f)
                            ) {
                                Text(stringResource(R.string.storage_settings))
                            }
                            OutlinedButton(
                                onClick = { onOpenAppInfo(app.packageName, app.appName) },
                                modifier = Modifier.weight(1f)
                            ) {
                                Text(stringResource(R.string.app_info))
                            }
                        }
                    }
                }
            }
        }
    }
}
