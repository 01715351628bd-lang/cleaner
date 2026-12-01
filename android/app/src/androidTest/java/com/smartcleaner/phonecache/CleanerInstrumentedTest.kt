package com.smartcleaner.phonecache

import android.content.Context
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.smartcleaner.phonecache.data.local.AppDatabase
import com.smartcleaner.phonecache.data.local.CleaningHistoryEntity
import com.smartcleaner.phonecache.data.model.CacheClearStatus
import com.smartcleaner.phonecache.domain.engine.AppCacheEngine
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
import java.io.File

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
    fun appCacheEngine_clearsOwnCacheOnlyAndPreservesFilesDir() = runBlocking {
        val cacheTestFile = File(context.cacheDir, "unit_probe_cache.tmp").apply {
            writeBytes(ByteArray(2048))
        }
        val appDataFile = File(context.filesDir, "preserve_me.txt").apply {
            writeText("must_remain_intact")
        }

        val telemetry = DeviceTelemetryEngine(context)
        val engine = AppCacheEngine(context, telemetry)
        val result = engine.clearOwnCache()

        assertTrue(result.status == CacheClearStatus.SUCCESS || result.status == CacheClearStatus.PARTIAL_SUCCESS)
        assertTrue(result.actualBytesCleared >= 2048L)
        assertTrue(!cacheTestFile.exists())
        assertTrue(appDataFile.exists())
        appDataFile.delete()
    }

    @Test
    fun roomHistory_persistsAndClearsActualDeletedBytes() = runBlocking {
        val dao = database.cleaningHistoryDao()
        dao.insert(
            CleaningHistoryEntity(
                timestampMillis = 1700000000000L,
                filesScanned = 8,
                filesActuallyDeleted = 8,
                actualBytesDeleted = 24_576L,
                category = "App Cache",
                status = "Success"
            )
        )
        val entries = dao.observeAll().first()
        assertEquals(1, entries.size)
        assertEquals(24_576L, entries.first().actualBytesDeleted)

        dao.clearAll()
        assertTrue(dao.observeAll().first().isEmpty())
    }

    @Test
    fun deviceTelemetryAndSystemCacheResolution_doNotThrowOnAndroid12() {
        val telemetry = DeviceTelemetryEngine(context)
        val storage = telemetry.getInternalStorageStats()
        val systemCache = SystemCacheEngine(context, telemetry).inspectCapabilities()

        assertTrue(storage.totalBytes > 0L)
        assertTrue(systemCache.sdkInt >= 26)
    }
}
