package com.smartcleaner.phonecache.domain.engine

import android.content.Context
import com.smartcleaner.phonecache.data.model.AppCacheClearResult
import com.smartcleaner.phonecache.data.model.AppCacheInfo
import com.smartcleaner.phonecache.data.model.CacheClearStatus
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

/**
 * Strictly clears ONLY this application's own cache directories
 * (context.cacheDir and context.externalCacheDir).
 *
 * Safety guarantees:
 * - Never touches context.filesDir, databases/, shared_prefs/, or datastore/.
 * - Never accesses shared storage, MediaStore, or other apps' directories.
 * - Verifies canonical paths so symlinks cannot escape the cache root.
 * - Reports exact byte lengths of actually deleted files.
 */
class AppCacheEngine(
    private val cacheDirsProvider: () -> List<File>,
    private val availableStorageProvider: () -> Long
) {
    constructor(context: Context, telemetryEngine: DeviceTelemetryEngine) : this(
        cacheDirsProvider = {
            listOfNotNull(context.cacheDir, context.externalCacheDir).distinctBy { safeCanonicalPath(it) }
        },
        availableStorageProvider = {
            telemetryEngine.getInternalStorageStats().availableBytes
        }
    )

    suspend fun inspectOwnCache(): AppCacheInfo = withContext(Dispatchers.IO) {
        val roots = cacheDirsProvider()
        var totalBytes = 0L
        var fileCount = 0

        for (root in roots) {
            if (!root.exists() || !root.isDirectory) continue
            val rootCanonical = safeCanonicalPath(root) ?: continue
            val stats = measureDirectoryFiles(root, rootCanonical)
            totalBytes += stats.first
            fileCount += stats.second
        }

        AppCacheInfo(
            sizeBytes = totalBytes,
            fileCount = fileCount,
            isMeasured = true
        )
    }

    suspend fun clearOwnCache(): AppCacheClearResult = withContext(Dispatchers.IO) {
        val preAvailableBytes = availableStorageProvider()
        val preCache = inspectOwnCache()

        if (preCache.fileCount == 0 && preCache.sizeBytes == 0L) {
            val postAvailableBytes = availableStorageProvider()
            return@withContext AppCacheClearResult(
                status = CacheClearStatus.NOTHING_TO_CLEAR,
                filesScanned = 0,
                filesDeleted = 0,
                failedFiles = 0,
                actualBytesCleared = 0L,
                preCacheBytes = 0L,
                postCacheBytes = 0L,
                preAvailableStorageBytes = preAvailableBytes,
                postAvailableStorageBytes = postAvailableBytes,
                timestampMillis = System.currentTimeMillis()
            )
        }

        val roots = cacheDirsProvider()
        var deletedFiles = 0
        var failedFiles = 0
        var actualDeletedBytes = 0L

        for (root in roots) {
            if (!root.exists() || !root.isDirectory) continue
            val rootCanonical = safeCanonicalPath(root) ?: continue
            val result = deleteChildrenStrictlyInside(root, rootCanonical)
            deletedFiles += result.deletedFiles
            failedFiles += result.failedFiles
            actualDeletedBytes += result.deletedBytes
        }

        val postCache = inspectOwnCache()
        val postAvailableBytes = availableStorageProvider()

        val status = when {
            deletedFiles == 0 && failedFiles > 0 -> CacheClearStatus.FAILURE
            failedFiles > 0 && deletedFiles > 0 -> CacheClearStatus.PARTIAL_SUCCESS
            deletedFiles > 0 -> CacheClearStatus.SUCCESS
            else -> CacheClearStatus.NOTHING_TO_CLEAR
        }

        AppCacheClearResult(
            status = status,
            filesScanned = preCache.fileCount,
            filesDeleted = deletedFiles,
            failedFiles = failedFiles,
            actualBytesCleared = actualDeletedBytes,
            preCacheBytes = preCache.sizeBytes,
            postCacheBytes = postCache.sizeBytes,
            preAvailableStorageBytes = preAvailableBytes,
            postAvailableStorageBytes = postAvailableBytes,
            timestampMillis = System.currentTimeMillis()
        )
    }

    private fun measureDirectoryFiles(dir: File, allowedRootCanonical: String): Pair<Long, Int> {
        val children = dir.listFiles() ?: return 0L to 0
        var totalBytes = 0L
        var count = 0

        for (child in children) {
            val childCanonical = safeCanonicalPath(child) ?: continue
            if (!isInsideRoot(childCanonical, allowedRootCanonical)) continue

            if (child.isDirectory) {
                val sub = measureDirectoryFiles(child, allowedRootCanonical)
                totalBytes += sub.first
                count += sub.second
            } else if (child.isFile) {
                totalBytes += child.length().coerceAtLeast(0L)
                count++
            }
        }
        return totalBytes to count
    }

    private fun deleteChildrenStrictlyInside(dir: File, allowedRootCanonical: String): DeletionCounters {
        val children = dir.listFiles() ?: return DeletionCounters()
        var deletedFiles = 0
        var failedFiles = 0
        var deletedBytes = 0L

        for (child in children) {
            val childCanonical = safeCanonicalPath(child)
            if (childCanonical == null || !isInsideRoot(childCanonical, allowedRootCanonical)) {
                failedFiles++
                continue
            }

            if (child.isDirectory) {
                val sub = deleteChildrenStrictlyInside(child, allowedRootCanonical)
                deletedFiles += sub.deletedFiles
                failedFiles += sub.failedFiles
                deletedBytes += sub.deletedBytes
                // Remove empty subdirectory (never the root cacheDir itself)
                if (child.listFiles()?.isEmpty() == true) {
                    child.delete()
                }
            } else if (child.isFile) {
                val size = child.length().coerceAtLeast(0L)
                if (child.delete()) {
                    deletedFiles++
                    deletedBytes += size
                } else {
                    failedFiles++
                }
            }
        }
        return DeletionCounters(deletedFiles, failedFiles, deletedBytes)
    }

    private data class DeletionCounters(
        val deletedFiles: Int = 0,
        val failedFiles: Int = 0,
        val deletedBytes: Long = 0L
    )

    companion object {
        internal fun safeCanonicalPath(file: File): String? {
            return try {
                file.canonicalPath
            } catch (_: Exception) {
                null
            }
        }

        internal fun isInsideRoot(candidateCanonical: String, rootCanonical: String): Boolean {
            if (candidateCanonical == rootCanonical) return false
            val prefix = if (rootCanonical.endsWith(File.separator)) rootCanonical else rootCanonical + File.separator
            return candidateCanonical.startsWith(prefix)
        }
    }
}
