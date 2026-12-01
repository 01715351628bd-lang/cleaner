package com.smartcleaner.phonecache

import com.smartcleaner.phonecache.data.model.CacheClearStatus
import com.smartcleaner.phonecache.domain.engine.AppCacheEngine
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File

class AppCacheEngineTest {

    @get:Rule
    val tempFolder = TemporaryFolder()

    @Test
    fun clearOwnCache_clearsOnlyCacheDirsAndPreservesFilesAndDatabases() = runTest {
        val sandbox = tempFolder.newFolder("app_sandbox")
        val cacheDir = File(sandbox, "cache").apply { mkdirs() }
        val extCacheDir = File(sandbox, "external_cache").apply { mkdirs() }
        val filesDir = File(sandbox, "files").apply { mkdirs() }
        val databasesDir = File(sandbox, "databases").apply { mkdirs() }

        val cacheFile1 = File(cacheDir, "image_thumb.tmp").apply { writeBytes(ByteArray(1024)) }
        val subCacheDir = File(cacheDir, "http").apply { mkdirs() }
        val cacheFile2 = File(subCacheDir, "resp.bin").apply { writeBytes(ByteArray(2048)) }
        val extCacheFile = File(extCacheDir, "preview.cache").apply { writeBytes(ByteArray(512)) }

        val importantFile = File(filesDir, "user_profile.json").apply { writeText("""{"user":"safe"}""") }
        val importantDb = File(databasesDir, "phone_cache_remover.db").apply { writeBytes(ByteArray(4096)) }

        var availableBytes = 10_000_000L
        val engine = AppCacheEngine(
            cacheDirsProvider = { listOf(cacheDir, extCacheDir) },
            availableStorageProvider = { availableBytes }
        )

        val before = engine.inspectOwnCache()
        assertEquals(3584L, before.sizeBytes)
        assertEquals(3, before.fileCount)

        availableBytes += 3584L
        val result = engine.clearOwnCache()

        assertEquals(CacheClearStatus.SUCCESS, result.status)
        assertEquals(3, result.filesScanned)
        assertEquals(3, result.filesDeleted)
        assertEquals(0, result.failedFiles)
        assertEquals(3584L, result.actualBytesCleared)
        assertEquals(3584L, result.preCacheBytes)
        assertEquals(0L, result.postCacheBytes)

        assertTrue(cacheDir.exists())
        assertTrue(extCacheDir.exists())
        assertTrue(!cacheFile1.exists() && !cacheFile2.exists() && !extCacheFile.exists())
        assertTrue(importantFile.exists())
        assertTrue(importantDb.exists())
    }

    @Test
    fun clearOwnCache_whenEmpty_reportsNothingToClearWithZeroBytes() = runTest {
        val cacheDir = tempFolder.newFolder("empty_cache")
        val engine = AppCacheEngine(
            cacheDirsProvider = { listOf(cacheDir) },
            availableStorageProvider = { 5_000_000L }
        )

        val result = engine.clearOwnCache()
        assertEquals(CacheClearStatus.NOTHING_TO_CLEAR, result.status)
        assertEquals(0L, result.actualBytesCleared)
        assertEquals(0, result.filesDeleted)
    }

    @Test
    fun isInsideRoot_rejectsRootItselfAndTraversalPaths() {
        val root = "/data/user/0/com.smartcleaner.phonecache/cache"
        assertTrue(AppCacheEngine.isInsideRoot("$root/file.tmp", root))
        assertTrue(!AppCacheEngine.isInsideRoot(root, root))
        assertTrue(!AppCacheEngine.isInsideRoot("/data/user/0/com.smartcleaner.phonecache/files/db", root))
        assertTrue(!AppCacheEngine.isInsideRoot("/data/user/0/com.smartcleaner.phonecache/cache_backup/x", root))
    }
}
