package com.mey.rexmax.data.database.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import com.mey.rexmax.data.database.entities.MediaItemEntity
import com.mey.rexmax.data.database.entities.PlaylistEntity
import com.mey.rexmax.data.database.entities.PlaylistMediaCrossRef
import com.mey.rexmax.data.database.entities.PlaylistWithItems
import com.mey.rexmax.data.database.entities.SearchHistoryEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface MediaDao {

    @Query("SELECT * FROM media_items ORDER BY lastPlayedAt DESC, createdAt DESC")
    fun observeAllMedia(): Flow<List<MediaItemEntity>>

    @Query("SELECT * FROM media_items WHERE id = :id LIMIT 1")
    suspend fun getMediaById(id: String): MediaItemEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMedia(item: MediaItemEntity)

    @Query("UPDATE media_items SET isFavorite = :favorite WHERE id = :id")
    suspend fun setFavorite(id: String, favorite: Boolean)

    @Query("UPDATE media_items SET resumePositionMs = :positionMs, durationMs = :durationMs WHERE id = :id")
    suspend fun updatePlaybackPosition(id: String, positionMs: Long, durationMs: Long)

    @Query("UPDATE media_items SET lastPlayedAt = 0, resumePositionMs = 0 WHERE isFavorite = 1 OR isSavedLink = 1")
    suspend fun resetHistoryKeepSaved()

    @Query("DELETE FROM media_items WHERE isFavorite = 0 AND isSavedLink = 0 AND id NOT IN (SELECT mediaId FROM playlist_items)")
    suspend fun pruneOrphanHistory()

    @Query("UPDATE media_items SET isSavedLink = 0 WHERE id = :id")
    suspend fun unsaveDirectLink(id: String)

    @Transaction
    @Query("SELECT * FROM playlists ORDER BY updatedAt DESC")
    fun observePlaylistsWithItems(): Flow<List<PlaylistWithItems>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertPlaylist(playlist: PlaylistEntity)

    @Query("UPDATE playlists SET name = :newName, updatedAt = :updatedAt WHERE id = :id")
    suspend fun renamePlaylist(id: String, newName: String, updatedAt: Long)

    @Query("DELETE FROM playlists WHERE id = :id")
    suspend fun deletePlaylist(id: String)

    @Query("DELETE FROM playlist_items WHERE playlistId = :playlistId")
    suspend fun clearPlaylistRefs(playlistId: String)

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun addItemToPlaylist(ref: PlaylistMediaCrossRef)

    @Query("DELETE FROM playlist_items WHERE playlistId = :playlistId AND mediaId = :mediaId")
    suspend fun removeItemFromPlaylist(playlistId: String, mediaId: String)

    @Query("SELECT * FROM search_history ORDER BY searchedAt DESC LIMIT 25")
    fun observeSearchHistory(): Flow<List<SearchHistoryEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertSearchQuery(entry: SearchHistoryEntity)

    @Query("DELETE FROM search_history")
    suspend fun clearSearchHistory()
}
