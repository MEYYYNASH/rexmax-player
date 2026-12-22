package com.mey.rexmax.data.database.entities

import androidx.room.Embedded
import androidx.room.Entity
import androidx.room.Junction
import androidx.room.PrimaryKey
import androidx.room.Relation

@Entity(tableName = "media_items")
data class MediaItemEntity(
    @PrimaryKey val id: String,
    val sourceType: String, // "youtube" or "direct"
    val title: String,
    val channel: String,
    val sourceUrl: String,
    val youtubeId: String? = null,
    val thumbnailUrl: String? = null,
    val durationMs: Long = 0L,
    val resumePositionMs: Long = 0L,
    val isFavorite: Boolean = false,
    val isSavedLink: Boolean = false,
    val lastPlayedAt: Long = 0L,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "playlists")
data class PlaylistEntity(
    @PrimaryKey val id: String,
    val name: String,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(
    tableName = "playlist_items",
    primaryKeys = ["playlistId", "mediaId"]
)
data class PlaylistMediaCrossRef(
    val playlistId: String,
    val mediaId: String,
    val addedAt: Long = System.currentTimeMillis()
)

data class PlaylistWithItems(
    @Embedded val playlist: PlaylistEntity,
    @Relation(
        parentColumn = "id",
        entityColumn = "id",
        associateBy = Junction(
            value = PlaylistMediaCrossRef::class,
            parentColumn = "playlistId",
            entityColumn = "mediaId"
        )
    )
    val items: List<MediaItemEntity>
)

@Entity(tableName = "search_history")
data class SearchHistoryEntity(
    @PrimaryKey val query: String,
    val searchedAt: Long = System.currentTimeMillis()
)
