package com.mey.rexmax.ui.linkplayer

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.BookmarkAdd
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Link
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.mey.rexmax.core.utils.UrlValidator
import com.mey.rexmax.data.database.entities.MediaItemEntity
import com.mey.rexmax.ui.components.MediaItemCard

@Composable
fun LinkPlayerScreen(
    savedLinks: List<MediaItemEntity>,
    onPlayDirectUrl: (url: String, title: String) -> Unit,
    onSaveDirectLink: (url: String, title: String) -> Unit,
    onDeleteSavedLink: (String) -> Unit,
    onPlayItem: (MediaItemEntity) -> Unit,
    onToggleFavorite: (MediaItemEntity) -> Unit,
    onAddToPlaylist: (MediaItemEntity) -> Unit
) {
    var urlInput by remember { mutableStateOf("") }
    var titleInput by remember { mutableStateOf("") }
    var touched by remember { mutableStateOf(false) }

    val validation = remember(urlInput) { UrlValidator.validateDirectStreamUrl(urlInput) }

    fun deriveTitle(): String {
        if (titleInput.isNotBlank()) return titleInput.trim()
        return validation.normalizedUrl.substringAfterLast('/').ifBlank { "Direct Stream" }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = MaterialTheme.colorScheme.surface
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("Direct Link Player", style = MaterialTheme.typography.titleLarge)
                    Text(
                        "Stream compatible HTTPS MP4, HLS (.m3u8), or DASH (.mpd) URLs natively with Media3 ExoPlayer.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )

                    OutlinedTextField(
                        value = urlInput,
                        onValueChange = {
                            urlInput = it
                            touched = true
                        },
                        label = { Text("HTTPS Video URL") },
                        placeholder = { Text("https://example.com/stream.m3u8") },
                        leadingIcon = { Icon(Icons.Default.Link, contentDescription = null) },
                        isError = touched && urlInput.isNotBlank() && !validation.isValid,
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    if (touched && urlInput.isNotBlank()) {
                        Text(
                            text = if (validation.isValid) {
                                "Valid HTTPS stream · ${validation.formatLabel}"
                            } else {
                                validation.errorMessage ?: "Invalid URL"
                            },
                            color = if (validation.isValid) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error,
                            style = MaterialTheme.typography.bodyMedium
                        )
                    }

                    OutlinedTextField(
                        value = titleInput,
                        onValueChange = { titleInput = it },
                        label = { Text("Title (Optional)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                        Button(
                            enabled = validation.isValid,
                            onClick = { onPlayDirectUrl(validation.normalizedUrl, deriveTitle()) },
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Default.PlayArrow, contentDescription = null)
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Play")
                        }
                        OutlinedButton(
                            enabled = validation.isValid,
                            onClick = { onSaveDirectLink(validation.normalizedUrl, deriveTitle()) },
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Default.BookmarkAdd, contentDescription = null)
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Save")
                        }
                    }
                }
            }
        }

        item {
            Text("Saved Video Links (${savedLinks.size})", style = MaterialTheme.typography.titleMedium)
        }

        if (savedLinks.isEmpty()) {
            item {
                Surface(shape = RoundedCornerShape(16.dp), color = MaterialTheme.colorScheme.surface) {
                    Column(modifier = Modifier.padding(20.dp)) {
                        Text("No saved links yet", style = MaterialTheme.typography.titleMedium)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            "Save authorized MP4, HLS, or DASH URLs above for quick access.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        } else {
            items(savedLinks, key = { it.id }) { item ->
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    MediaItemCard(
                        item = item,
                        onPlay = onPlayItem,
                        onToggleFavorite = onToggleFavorite,
                        onAddToPlaylist = onAddToPlaylist,
                        modifier = Modifier.weight(1f)
                    )
                    IconButton(onClick = { onDeleteSavedLink(item.id) }) {
                        Icon(Icons.Default.Delete, contentDescription = "Delete saved link")
                    }
                }
            }
        }
    }
}
