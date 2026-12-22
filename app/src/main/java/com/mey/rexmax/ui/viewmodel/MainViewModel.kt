package com.mey.rexmax.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.mey.rexmax.core.theme.AppThemeMode
import com.mey.rexmax.core.utils.NetworkMonitor
import com.mey.rexmax.data.database.RexMaxDatabase
import com.mey.rexmax.data.database.entities.MediaItemEntity
import com.mey.rexmax.data.database.entities.PlaylistWithItems
import com.mey.rexmax.data.database.entities.SearchHistoryEntity
import com.mey.rexmax.data.preferences.PreferencesRepository
import com.mey.rexmax.data.preferences.UserPreferences
import com.mey.rexmax.data.repository.RexMaxRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class MainViewModel(application: Application) : AndroidViewModel(application) {

    private val db = RexMaxDatabase.getInstance(application)
    private val repository = RexMaxRepository(db.mediaDao())
    private val prefsRepo = PreferencesRepository(application)
    private val networkMonitor = NetworkMonitor(application)

    val allMedia: StateFlow<List<MediaItemEntity>> = repository.allMedia
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val playlists: StateFlow<List<PlaylistWithItems>> = repository.playlists
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val searchHistory: StateFlow<List<SearchHistoryEntity>> = repository.searchHistory
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val preferences: StateFlow<UserPreferences> = prefsRepo.preferences
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), UserPreferences())

    val isOnline: StateFlow<Boolean> = networkMonitor.isOnline
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), networkMonitor.isCurrentlyOnline())

    private val _activePlayerItem = MutableStateFlow<MediaItemEntity?>(null)
    val activePlayerItem: StateFlow<MediaItemEntity?> = _activePlayerItem.asStateFlow()

    private val _playlistPickerItem = MutableStateFlow<MediaItemEntity?>(null)
    val playlistPickerItem: StateFlow<MediaItemEntity?> = _playlistPickerItem.asStateFlow()

    private val _pendingDiscoverQuery = MutableStateFlow<String?>(null)
    val pendingDiscoverQuery: StateFlow<String?> = _pendingDiscoverQuery.asStateFlow()

    fun setPendingDiscoverQuery(query: String?) {
        _pendingDiscoverQuery.value = query
    }

    fun playMediaItem(item: MediaItemEntity) {
        viewModelScope.launch {
            val recorded = repository.recordPlayback(
                id = item.id,
                sourceType = item.sourceType,
                title = item.title,
                channel = item.channel,
                sourceUrl = item.sourceUrl,
                youtubeId = item.youtubeId,
                thumbnailUrl = item.thumbnailUrl,
                isSavedLink = item.isSavedLink
            )
            _activePlayerItem.value = recorded
        }
    }

    fun playYouTubeVideo(videoId: String, title: String, channel: String = "YouTube") {
        val cleanTitle = title.ifBlank { "YouTube Video ($videoId)" }
        viewModelScope.launch {
            val recorded = repository.recordPlayback(
                id = "yt:$videoId",
                sourceType = "youtube",
                title = cleanTitle,
                channel = channel,
                sourceUrl = "https://www.youtube.com/watch?v=$videoId",
                youtubeId = videoId,
                thumbnailUrl = "https://i.ytimg.com/vi/$videoId/hqdefault.jpg"
            )
            _activePlayerItem.value = recorded
        }
    }

    fun playDirectUrl(url: String, title: String) {
        viewModelScope.launch {
            val recorded = repository.recordPlayback(
                id = "direct:$url",
                sourceType = "direct",
                title = title,
                channel = "Direct Stream",
                sourceUrl = url
            )
            _activePlayerItem.value = recorded
        }
    }

    fun saveDirectLink(url: String, title: String) {
        viewModelScope.launch {
            repository.saveDirectLink(url, title)
        }
    }

    fun deleteSavedLink(id: String) {
        viewModelScope.launch {
            repository.deleteSavedLink(id)
        }
    }

    fun closePlayer() {
        _activePlayerItem.value = null
    }

    fun updatePlaybackPosition(id: String, positionMs: Long, durationMs: Long) {
        viewModelScope.launch {
            repository.updatePlaybackPosition(id, positionMs, durationMs)
        }
    }

    fun toggleFavorite(item: MediaItemEntity) {
        viewModelScope.launch {
            repository.toggleFavorite(item)
            val current = _activePlayerItem.value
            if (current != null && current.id == item.id) {
                _activePlayerItem.value = current.copy(isFavorite = !current.isFavorite)
            }
        }
    }

    fun openPlaylistPicker(item: MediaItemEntity) {
        _playlistPickerItem.value = item
    }

    fun closePlaylistPicker() {
        _playlistPickerItem.value = null
    }

    fun createPlaylist(name: String, initialItem: MediaItemEntity? = null) {
        viewModelScope.launch {
            repository.createPlaylist(name.trim(), initialItem)
        }
    }

    fun renamePlaylist(id: String, newName: String) {
        viewModelScope.launch {
            repository.renamePlaylist(id, newName.trim())
        }
    }

    fun deletePlaylist(id: String) {
        viewModelScope.launch {
            repository.deletePlaylist(id)
        }
    }

    fun toggleItemInPlaylist(playlistId: String, item: MediaItemEntity, currentlyInPlaylist: Boolean) {
        viewModelScope.launch {
            repository.toggleItemInPlaylist(playlistId, item, currentlyInPlaylist)
        }
    }

    fun recordSearch(query: String) {
        if (query.isBlank()) return
        viewModelScope.launch {
            repository.recordSearch(query)
        }
    }

    fun clearSearchHistory() {
        viewModelScope.launch {
            repository.clearSearchHistory()
        }
    }

    fun clearWatchHistory() {
        viewModelScope.launch {
            repository.clearWatchHistory()
        }
    }

    fun setThemeMode(mode: AppThemeMode) {
        viewModelScope.launch {
            prefsRepo.setThemeMode(mode)
        }
    }

    fun setDefaultSpeed(speed: Float) {
        viewModelScope.launch {
            prefsRepo.setDefaultSpeed(speed)
        }
    }

    fun setAutoRotate(enabled: Boolean) {
        viewModelScope.launch {
            prefsRepo.setAutoRotate(enabled)
        }
    }
}
