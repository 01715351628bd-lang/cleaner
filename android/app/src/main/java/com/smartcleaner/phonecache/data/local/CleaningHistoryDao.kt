package com.smartcleaner.phonecache.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface CleaningHistoryDao {
    @Query("SELECT * FROM cleaning_history ORDER BY timestampMillis DESC")
    fun observeAll(): Flow<List<CleaningHistoryEntity>>

    @Query("SELECT * FROM cleaning_history ORDER BY timestampMillis DESC LIMIT 1")
    fun observeLatest(): Flow<CleaningHistoryEntity?>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(entry: CleaningHistoryEntity): Long

    @Query("DELETE FROM cleaning_history")
    suspend fun clearAll()
}
