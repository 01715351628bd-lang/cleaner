package com.smartcleaner.phonecache

import android.content.Context
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.smartcleaner.phonecache.data.local.AppDatabase
import com.smartcleaner.phonecache.data.local.CleaningHistoryEntity
import com.smartcleaner.phonecache.domain.engine.DeviceTelemetryEngine
import com.smartcleaner.phonecache.domain.engine.SystemCacheEngine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class CleanerInstrumentedTest {

    private lateinit var context: Context
    private lateinit var database: AppDatabase

    @Before
    fun setup() {
        context = ApplicationProvider.getApplicationContext()
        database = Room.inMemoryDatabaseBuilder(context, AppDatabase::class.java)
            .allowMainThreadQueries()
            .build()
    }

    @After
    fun teardown() {
        database.close()
    }

    @Test
    fun roomHistory_persistsAndClearsActualDeletedBytes() = runBlocking {
        val dao = database.cleaningHistoryDao()
        dao.insert(
            CleaningHistoryEntity(
                timestampMillis = 1700000000000L,
                filesScanned = 124,
                filesActuallyDeleted = 12,
                actualBytesDeleted = 18_432_000L,
                category = "One Tap Clean",
                status = "Completed"
            )
        )
        val entries = dao.observeAll().first()
        assertEquals(1, entries.size)
        assertEquals(18_432_000L, entries.first().actualBytesDeleted)

        dao.clearAll()
        assertTrue(dao.observeAll().first().isEmpty())
    }

    @Test
    fun deviceTelemetryAndSystemCacheResolution_doNotThrowOnAndroid12() {
        val telemetry = DeviceTelemetryEngine(context)
        val storage = telemetry.getInternalStorageStats()
        val ram = telemetry.getRamStats()
        val systemCache = SystemCacheEngine(context, telemetry).inspectCapabilities()

        assertTrue(storage.totalBytes > 0L)
        assertTrue(ram.totalBytes > 0L)
        assertTrue(systemCache.sdkInt >= 26)
    }
}
