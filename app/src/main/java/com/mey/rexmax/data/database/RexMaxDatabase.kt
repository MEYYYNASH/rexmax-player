package com.mey.rexmax.data.database

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.mey.rexmax.data.database.dao.MediaDao
import com.mey.rexmax.data.database.entities.MediaItemEntity
import com.mey.rexmax.data.database.entities.PlaylistEntity
import com.mey.rexmax.data.database.entities.PlaylistMediaCrossRef
import com.mey.rexmax.data.database.entities.SearchHistoryEntity

@Database(
    entities = [
        MediaItemEntity::class,
        PlaylistEntity::class,
        PlaylistMediaCrossRef::class,
        SearchHistoryEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class RexMaxDatabase : RoomDatabase() {
    abstract fun mediaDao(): MediaDao

    companion object {
        @Volatile
        private var INSTANCE: RexMaxDatabase? = null

        fun getInstance(context: Context): RexMaxDatabase {
            return INSTANCE ?: synchronized(this) {
                val db = Room.databaseBuilder(
                    context.applicationContext,
                    RexMaxDatabase::class.java,
                    "rexmax_local.db"
                ).build()
                INSTANCE = db
                db
            }
        }
    }
}
