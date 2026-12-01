package com.smartcleaner.phonecache.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "cleaning_history")
data class CleaningHistoryEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0,
    val timestampMillis: Long,
    val filesScanned: Int,
    val filesActuallyDeleted: Int,
    val actualBytesDeleted: Long,
    val category: String,
    val status: String
)
