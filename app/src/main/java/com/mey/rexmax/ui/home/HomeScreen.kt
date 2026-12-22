package com.mey.rexmax.ui.home

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Link
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import com.mey.rexmax.data.database.entities.MediaItemEntity
import com.mey.rexmax.ui.components.MediaItemCard

private val DISCOVERY_TOPICS = listOf(
    "4K Nature",
    "Live Music",
    "Tech Reviews",
    "Science Documentaries",
    "Podcasts",
    "Android Development"
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HomeScreen(
    items: List<MediaItemEntity>,
    onQuickSearch: (String) -> Unit,
    onOpenDiscover: () -> Unit,
    onOpenLinkPlayer: () -> Unit,
    onPlayItem: (MediaItemEntity) -> Unit,
    onToggleFavorite: (MediaItemEntity) -> Unit,
    onAddToPlaylist: (MediaItemEntity) -> Unit
) {
    var searchText by remember { mutableStateOf("") }
    val continueWatching = remember(items) { items.filter { it.resumePositionMs > 5000L && it.lastPlayedAt > 0L } }
    val recentlyPlayed = remember(items) { items.filter { it.lastPlayedAt > 0L }.take(10) }
    val favorites = remember(items) { items.filter { it.isFavorite }.take(10) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp)
    ) {
        item {
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = MaterialTheme.colorScheme.surface
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(
                        "Stream YouTube & direct video links privately.",
                        style = MaterialTheme.typography.titleLarge
                    )
                    OutlinedTextField(
                        value = searchText,
                        onValueChange = { searchText = it },
                        placeholder = { Text("Search YouTube or paste link...") },
                        leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                        keyboardActions = KeyboardActions(onSearch = {
                            if (searchText.isNotBlank()) {
                                onQuickSearch(searchText.trim())
                                searchText = ""
                            } else {
                                onOpenDiscover()
                            }
                        }),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                        Button(onClick = onOpenDiscover, modifier = Modifier.weight(1f)) {
                            Icon(Icons.Default.Explore, contentDescription = null)
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("YouTube")
                        }
                        OutlinedButton(onClick = onOpenLinkPlayer, modifier = Modifier.weight(1f)) {
                            Icon(Icons.Default.Link, contentDescription = null)
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Link Player")
                        }
                    }
                }
            }
        }

        if (continueWatching.isNotEmpty()) {
            item {
                Text("Continue Watching", style = MaterialTheme.typography.titleMedium)
                Spacer(modifier = Modifier.height(10.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    items(continueWatching, key = { it.id }) { item ->
                        MediaItemCard(
                            item = item,
                            onPlay = onPlayItem,
                            onToggleFavorite = onToggleFavorite,
                            onAddToPlaylist = onAddToPlaylist,
                            modifier = Modifier.width(260.dp)
                        )
                    }
                }
            }
        }

        if (recentlyPlayed.isNotEmpty()) {
            item {
                Text("Recently Played", style = MaterialTheme.typography.titleMedium)
            }
            items(recentlyPlayed, key = { "recent_${it.id}" }) { item ->
                MediaItemCard(
                    item = item,
                    onPlay = onPlayItem,
                    onToggleFavorite = onToggleFavorite,
                    onAddToPlaylist = onAddToPlaylist
                )
            }
        }

        if (favorites.isNotEmpty()) {
            item {
                Text("Favorite Videos", style = MaterialTheme.typography.titleMedium)
            }
            items(favorites, key = { "fav_${it.id}" }) { item ->
                MediaItemCard(
                    item = item,
                    onPlay = onPlayItem,
                    onToggleFavorite = onToggleFavorite,
                    onAddToPlaylist = onAddToPlaylist
                )
            }
        }

        if (recentlyPlayed.isEmpty() && favorites.isEmpty()) {
            item {
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = MaterialTheme.colorScheme.surface
                ) {
                    Column(modifier = Modifier.padding(20.dp)) {
                        Text("Local Shelf Ready", style = MaterialTheme.typography.titleMedium)
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            "Videos you play, favorite, or save appear here automatically—stored only on your device.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }

        item {
            Text("Discovery Shortcuts", style = MaterialTheme.typography.titleMedium)
            Spacer(modifier = Modifier.height(8.dp))
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                DISCOVERY_TOPICS.forEach { topic ->
                    FilterChip(
                        selected = false,
                        onClick = { onQuickSearch(topic) },
                        label = { Text(topic) }
                    )
                }
            }
        }
    }
}
