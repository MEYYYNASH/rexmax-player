package com.mey.rexmax.data.repository

import com.mey.rexmax.data.database.dao.MediaDao
import com.mey.rexmax.data.database.entities.MediaItemEntity
import com.mey.rexmax.data.database.entities.PlaylistEntity
import com.mey.rexmax.data.database.entities.PlaylistMediaCrossRef
import com.mey.rexmax.data.database.entities.PlaylistWithItems
import com.mey.rexmax.data.database.entities.SearchHistoryEntity
import kotlinx.coroutines.flow.Flow
import java.util.UUID

class RexMaxRepository(private val dao: MediaDao) {

    val allMedia: Flow<List<MediaItemEntity>> = dao.observeAllMedia()
    val playlists: Flow<List<PlaylistWithItems>> = dao.observePlaylistsWithItems()
    val searchHistory: Flow<List<SearchHistoryEntity>> = dao.observeSearchHistory()

    suspend fun recordPlayback(
        id: String,
        sourceType: String,
        title: String,
        channel: String,
        sourceUrl: String,
        youtubeId: String? = null,
        thumbnailUrl: String? = null,
        isSavedLink: Boolean = false
    ): MediaItemEntity {
        val existing = dao.getMediaById(id)
        val now = System.currentTimeMillis()
        val item = if (existing != null) {
            existing.copy(
                title = title.ifBlank { existing.title },
                channel = channel.ifBlank { existing.channel },
                thumbnailUrl = thumbnailUrl ?: existing.thumbnailUrl,
                isSavedLink = existing.isSavedLink || isSavedLink,
                lastPlayedAt = now
            )
        } else {
            MediaItemEntity(
                id = id,
                sourceType = sourceType,
                title = title,
                channel = channel,
                sourceUrl = sourceUrl,
                youtubeId = youtubeId,
                thumbnailUrl = thumbnailUrl,
                isSavedLink = isSavedLink,
                lastPlayedAt = now,
                createdAt = now
            )
        }
        dao.upsertMedia(item)
        return item
    }

    suspend fun saveDirectLink(url: String, title: String) {
        val id = "direct:$url"
        val existing = dao.getMediaById(id)
        val item = existing?.copy(title = title.ifBlank { existing.title }, isSavedLink = true)
            ?: MediaItemEntity(
                id = id,
                sourceType = "direct",
                title = title,
                channel = "Direct Stream",
                sourceUrl = url,
                isSavedLink = true
            )
        dao.upsertMedia(item)
    }

    suspend fun deleteSavedLink(id: String) {
        dao.unsaveDirectLink(id)
        dao.pruneOrphanHistory()
    }

    suspend fun toggleFavorite(item: MediaItemEntity) {
        val existing = dao.getMediaById(item.id)
        if (existing == null) {
            dao.upsertMedia(item.copy(isFavorite = true))
        } else {
            dao.setFavorite(item.id, !existing.isFavorite)
            if (existing.isFavorite) {
                dao.pruneOrphanHistory()
            }
        }
    }

    suspend fun updatePlaybackPosition(id: String, positionMs: Long, durationMs: Long) {
        dao.updatePlaybackPosition(id, positionMs, durationMs)
    }

    suspend fun clearWatchHistory() {
        dao.resetHistoryKeepSaved()
        dao.pruneOrphanHistory()
    }

    suspend fun createPlaylist(name: String, initialItem: MediaItemEntity? = null) {
        val id = "pl_${UUID.randomUUID()}"
        val now = System.currentTimeMillis()
        dao.upsertPlaylist(PlaylistEntity(id = id, name = name, createdAt = now, updatedAt = now))
        if (initialItem != null) {
            if (dao.getMediaById(initialItem.id) == null) {
                dao.upsertMedia(initialItem)
            }
            dao.addItemToPlaylist(PlaylistMediaCrossRef(playlistId = id, mediaId = initialItem.id, addedAt = now))
        }
    }

    suspend fun renamePlaylist(id: String, newName: String) {
        dao.renamePlaylist(id, newName, System.currentTimeMillis())
    }

    suspend fun deletePlaylist(id: String) {
        dao.clearPlaylistRefs(id)
        dao.deletePlaylist(id)
        dao.pruneOrphanHistory()
    }

    suspend fun toggleItemInPlaylist(playlistId: String, item: MediaItemEntity, currentlyInPlaylist: Boolean) {
        if (currentlyInPlaylist) {
            dao.removeItemFromPlaylist(playlistId, item.id)
        } else {
            if (dao.getMediaById(item.id) == null) {
                dao.upsertMedia(item)
            }
            dao.addItemToPlaylist(PlaylistMediaCrossRef(playlistId = playlistId, mediaId = item.id))
        }
    }

    suspend fun recordSearch(query: String) {
        dao.upsertSearchQuery(SearchHistoryEntity(query = query.trim(), searchedAt = System.currentTimeMillis()))
    }

    suspend fun clearSearchHistory() {
        dao.clearSearchHistory()
    }
}
