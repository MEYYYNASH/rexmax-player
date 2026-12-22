package com.mey.rexmax.ui.library

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.mey.rexmax.data.database.entities.MediaItemEntity
import com.mey.rexmax.data.database.entities.PlaylistWithItems
import com.mey.rexmax.ui.components.MediaItemCard

@Composable
fun LibraryScreen(
    items: List<MediaItemEntity>,
    playlists: List<PlaylistWithItems>,
    onPlayItem: (MediaItemEntity) -> Unit,
    onToggleFavorite: (MediaItemEntity) -> Unit,
    onAddToPlaylist: (MediaItemEntity) -> Unit,
    onCreatePlaylist: (String) -> Unit,
    onRenamePlaylist: (String, String) -> Unit,
    onDeletePlaylist: (String) -> Unit,
    onRemoveFromPlaylist: (String, MediaItemEntity) -> Unit,
    onClearWatchHistory: () -> Unit,
    onDeleteSavedLink: (String) -> Unit
) {
    var selectedTab by remember { mutableIntStateOf(0) }
    var selectedPlaylistId by remember { mutableStateOf<String?>(null) }
    var newPlaylistName by remember { mutableStateOf("") }
    var renameTarget by remember { mutableStateOf<PlaylistWithItems?>(null) }
    var renameText by remember { mutableStateOf("") }

    val favorites = remember(items) { items.filter { it.isFavorite } }
    val history = remember(items) { items.filter { it.lastPlayedAt > 0L } }
    val savedLinks = remember(items) { items.filter { it.isSavedLink } }
    val activePlaylist = playlists.firstOrNull { it.playlist.id == selectedPlaylistId }

    Column(modifier = Modifier.fillMaxSize()) {
        TabRow(selectedTabIndex = selectedTab) {
            listOf("Favorites", "Playlists", "History", "Links").forEachIndexed { idx, label ->
                Tab(
                    selected = selectedTab == idx,
                    onClick = {
                        selectedTab = idx
                        selectedPlaylistId = null
                    },
                    text = { Text(label) }
                )
            }
        }

        when (selectedTab) {
            0 -> {
                if (favorites.isEmpty()) {
                    EmptyLibraryState("No favorites yet", "Tap the heart on any video to keep it here offline.")
                } else {
                    LazyColumn(
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        items(favorites, key = { it.id }) { item ->
                            MediaItemCard(item, onPlayItem, onToggleFavorite, onAddToPlaylist)
                        }
                    }
                }
            }

            1 -> {
                if (activePlaylist != null) {
                    LazyColumn(
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                IconButton(onClick = { selectedPlaylistId = null }) {
                                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                                }
                                Text(activePlaylist.playlist.name, style = MaterialTheme.typography.titleLarge)
                            }
                        }
                        if (activePlaylist.items.isEmpty()) {
                            item {
                                Text(
                                    "This playlist is empty.",
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        } else {
                            items(activePlaylist.items, key = { it.id }) { item ->
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    MediaItemCard(
                                        item = item,
                                        onPlay = onPlayItem,
                                        onToggleFavorite = onToggleFavorite,
                                        onAddToPlaylist = onAddToPlaylist,
                                        modifier = Modifier.weight(1f)
                                    )
                                    IconButton(onClick = { onRemoveFromPlaylist(activePlaylist.playlist.id, item) }) {
                                        Icon(Icons.Default.Delete, contentDescription = "Remove")
                                    }
                                }
                            }
                        }
                    }
                } else {
                    LazyColumn(
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedTextField(
                                    value = newPlaylistName,
                                    onValueChange = { newPlaylistName = it },
                                    placeholder = { Text("New playlist name") },
                                    singleLine = true,
                                    modifier = Modifier.weight(1f)
                                )
                                Button(
                                    enabled = newPlaylistName.isNotBlank(),
                                    onClick = {
                                        onCreatePlaylist(newPlaylistName)
                                        newPlaylistName = ""
                                    }
                                ) {
                                    Text("Create")
                                }
                            }
                        }
                        items(playlists, key = { it.playlist.id }) { pl ->
                            Surface(
                                shape = RoundedCornerShape(16.dp),
                                color = MaterialTheme.colorScheme.surface,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { selectedPlaylistId = pl.playlist.id }
                            ) {
                                Row(
                                    modifier = Modifier.padding(16.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(pl.playlist.name, style = MaterialTheme.typography.titleMedium)
                                        Text(
                                            "${pl.items.size} videos",
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                    IconButton(onClick = {
                                        renameTarget = pl
                                        renameText = pl.playlist.name
                                    }) {
                                        Icon(Icons.Default.Edit, contentDescription = "Rename")
                                    }
                                    IconButton(onClick = { onDeletePlaylist(pl.playlist.id) }) {
                                        Icon(Icons.Default.Delete, contentDescription = "Delete")
                                    }
                                }
                            }
                        }
                    }
                }
            }

            2 -> {
                if (history.isEmpty()) {
                    EmptyLibraryState("No watch history", "Videos you play appear here locally with resume position.")
                } else {
                    LazyColumn(
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            OutlinedButton(onClick = onClearWatchHistory) {
                                Icon(Icons.Default.Delete, contentDescription = null)
                                Text("  Clear Watch History")
                            }
                        }
                        items(history, key = { it.id }) { item ->
                            MediaItemCard(item, onPlayItem, onToggleFavorite, onAddToPlaylist)
                        }
                    }
                }
            }

            3 -> {
                if (savedLinks.isEmpty()) {
                    EmptyLibraryState("No saved direct links", "Save direct MP4 or HLS URLs from the Link Player tab.")
                } else {
                    LazyColumn(
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        items(savedLinks, key = { it.id }) { item ->
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                MediaItemCard(
                                    item = item,
                                    onPlay = onPlayItem,
                                    onToggleFavorite = onToggleFavorite,
                                    onAddToPlaylist = onAddToPlaylist,
                                    modifier = Modifier.weight(1f)
                                )
                                IconButton(onClick = { onDeleteSavedLink(item.id) }) {
                                    Icon(Icons.Default.Delete, contentDescription = "Remove link")
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    renameTarget?.let { target ->
        AlertDialog(
            onDismissRequest = { renameTarget = null },
            title = { Text("Rename Playlist") },
            text = {
                OutlinedTextField(
                    value = renameText,
                    onValueChange = { renameText = it },
                    singleLine = true
                )
            },
            confirmButton = {
                Button(
                    enabled = renameText.isNotBlank(),
                    onClick = {
                        onRenamePlaylist(target.playlist.id, renameText)
                        renameTarget = null
                    }
                ) {
                    Text("Save")
                }
            },
            dismissButton = {
                TextButton(onClick = { renameTarget = null }) { Text("Cancel") }
            }
        )
    }
}

@Composable
private fun EmptyLibraryState(title: String, subtitle: String) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Text(title, style = MaterialTheme.typography.titleMedium)
        Spacer(modifier = Modifier.height(6.dp))
        Text(
            subtitle,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}
