package com.mey.rexmax

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Link
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.VideoLibrary
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.mey.rexmax.core.theme.RexMaxTheme
import com.mey.rexmax.player.media3.DirectPlayerScreen
import com.mey.rexmax.player.youtube.YouTubeWebPlayerScreen
import com.mey.rexmax.ui.components.PlaylistPickerDialog
import com.mey.rexmax.ui.components.RexMaxLogo
import com.mey.rexmax.ui.discover.DiscoverScreen
import com.mey.rexmax.ui.home.HomeScreen
import com.mey.rexmax.ui.library.LibraryScreen
import com.mey.rexmax.ui.linkplayer.LinkPlayerScreen
import com.mey.rexmax.ui.settings.SettingsScreen
import com.mey.rexmax.ui.viewmodel.MainViewModel
import kotlinx.coroutines.delay

enum class MainNavDestination(val label: String, val icon: ImageVector) {
    HOME("Home", Icons.Default.Home),
    DISCOVER("Discover", Icons.Default.Explore),
    LINK_PLAYER("Link", Icons.Default.Link),
    LIBRARY("Library", Icons.Default.VideoLibrary),
    SETTINGS("Settings", Icons.Default.Settings)
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            RexMaxApp()
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun RexMaxApp(vm: MainViewModel = viewModel()) {
    val prefs by vm.preferences.collectAsState()
    val allMedia by vm.allMedia.collectAsState()
    val playlists by vm.playlists.collectAsState()
    val searchHistory by vm.searchHistory.collectAsState()
    val isOnline by vm.isOnline.collectAsState()
    val activePlayerItem by vm.activePlayerItem.collectAsState()
    val playlistPickerItem by vm.playlistPickerItem.collectAsState()
    val pendingDiscoverQuery by vm.pendingDiscoverQuery.collectAsState()

    var currentTab by remember { mutableStateOf(MainNavDestination.HOME) }
    var showSplash by remember { mutableStateOf(true) }

    LaunchedEffect(Unit) {
        delay(550L)
        showSplash = false
    }

    RexMaxTheme(themeMode = prefs.themeMode) {
        Box(modifier = Modifier.fillMaxSize()) {
            Scaffold(
                topBar = {
                    TopAppBar(
                        title = { RexMaxLogo(iconSize = 30.dp) },
                        colors = TopAppBarDefaults.topAppBarColors(
                            containerColor = MaterialTheme.colorScheme.surface
                        )
                    )
                },
                bottomBar = {
                    NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                        MainNavDestination.entries.forEach { dest ->
                            NavigationBarItem(
                                selected = currentTab == dest,
                                onClick = { currentTab = dest },
                                icon = { Icon(dest.icon, contentDescription = dest.label) },
                                label = { Text(dest.label) }
                            )
                        }
                    }
                }
            ) { innerPadding ->
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                ) {
                    if (!isOnline) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(MaterialTheme.colorScheme.surfaceVariant)
                                .padding(horizontal = 16.dp, vertical = 8.dp)
                        ) {
                            Text(
                                "Offline Mode · Local library remains accessible",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                    }

                    when (currentTab) {
                        MainNavDestination.HOME -> HomeScreen(
                            items = allMedia,
                            onQuickSearch = { q ->
                                vm.setPendingDiscoverQuery(q)
                                currentTab = MainNavDestination.DISCOVER
                            },
                            onOpenDiscover = { currentTab = MainNavDestination.DISCOVER },
                            onOpenLinkPlayer = { currentTab = MainNavDestination.LINK_PLAYER },
                            onPlayItem = vm::playMediaItem,
                            onToggleFavorite = vm::toggleFavorite,
                            onAddToPlaylist = vm::openPlaylistPicker
                        )

                        MainNavDestination.DISCOVER -> DiscoverScreen(
                            pendingQuery = pendingDiscoverQuery,
                            onConsumePendingQuery = { vm.setPendingDiscoverQuery(null) },
                            searchHistory = searchHistory,
                            isOnline = isOnline,
                            onRecordSearch = vm::recordSearch,
                            onClearSearchHistory = vm::clearSearchHistory,
                            onVideoSelected = { id, title -> vm.playYouTubeVideo(id, title) }
                        )

                        MainNavDestination.LINK_PLAYER -> LinkPlayerScreen(
                            savedLinks = allMedia.filter { it.isSavedLink },
                            onPlayDirectUrl = vm::playDirectUrl,
                            onSaveDirectLink = vm::saveDirectLink,
                            onDeleteSavedLink = vm::deleteSavedLink,
                            onPlayItem = vm::playMediaItem,
                            onToggleFavorite = vm::toggleFavorite,
                            onAddToPlaylist = vm::openPlaylistPicker
                        )

                        MainNavDestination.LIBRARY -> LibraryScreen(
                            items = allMedia,
                            playlists = playlists,
                            onPlayItem = vm::playMediaItem,
                            onToggleFavorite = vm::toggleFavorite,
                            onAddToPlaylist = vm::openPlaylistPicker,
                            onCreatePlaylist = { name -> vm.createPlaylist(name) },
                            onRenamePlaylist = vm::renamePlaylist,
                            onDeletePlaylist = vm::deletePlaylist,
                            onRemoveFromPlaylist = { plId, item -> vm.toggleItemInPlaylist(plId, item, true) },
                            onClearWatchHistory = vm::clearWatchHistory,
                            onDeleteSavedLink = vm::deleteSavedLink
                        )

                        MainNavDestination.SETTINGS -> SettingsScreen(
                            preferences = prefs,
                            mediaCount = allMedia.size,
                            playlistCount = playlists.size,
                            searchHistoryCount = searchHistory.size,
                            onThemeChange = vm::setThemeMode,
                            onSpeedChange = vm::setDefaultSpeed,
                            onAutoRotateChange = vm::setAutoRotate,
                            onClearSearchHistory = vm::clearSearchHistory,
                            onClearWatchHistory = vm::clearWatchHistory
                        )
                    }
                }
            }

            activePlayerItem?.let { item ->
                if (item.sourceType == "direct") {
                    DirectPlayerScreen(
                        item = item,
                        defaultSpeed = prefs.defaultPlaybackSpeed,
                        autoRotateFullscreen = prefs.autoRotateFullscreen,
                        isOnline = isOnline,
                        onProgressUpdate = vm::updatePlaybackPosition,
                        onToggleFavorite = vm::toggleFavorite,
                        onAddToPlaylist = vm::openPlaylistPicker,
                        onClose = vm::closePlayer
                    )
                } else {
                    YouTubeWebPlayerScreen(
                        item = item,
                        isOnline = isOnline,
                        autoRotateFullscreen = prefs.autoRotateFullscreen,
                        onToggleFavorite = vm::toggleFavorite,
                        onAddToPlaylist = vm::openPlaylistPicker,
                        onClose = vm::closePlayer
                    )
                }
            }

            playlistPickerItem?.let { pickerItem ->
                PlaylistPickerDialog(
                    item = pickerItem,
                    playlists = playlists,
                    onToggleItemInPlaylist = vm::toggleItemInPlaylist,
                    onCreatePlaylist = vm::createPlaylist,
                    onDismiss = vm::closePlaylistPicker
                )
            }

            AnimatedVisibility(
                visible = showSplash,
                enter = fadeIn(),
                exit = fadeOut()
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(MaterialTheme.colorScheme.background),
                    contentAlignment = Alignment.Center
                ) {
                    RexMaxLogo(iconSize = 56.dp)
                }
            }
        }
    }
}
