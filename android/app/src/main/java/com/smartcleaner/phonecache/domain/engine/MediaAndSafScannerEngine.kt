package com.smartcleaner.phonecache.domain.engine

import android.app.PendingIntent
import android.content.ContentUris
import android.content.Context
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import androidx.documentfile.provider.DocumentFile
import com.smartcleaner.phonecache.data.model.DuplicateGroup
import com.smartcleaner.phonecache.data.model.EmptyFolderItem
import com.smartcleaner.phonecache.data.model.FileCategory
import com.smartcleaner.phonecache.data.model.ScanSnapshot
import com.smartcleaner.phonecache.data.model.ScannableFileItem
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import java.security.MessageDigest
import kotlin.coroutines.coroutineContext

object StorageSafetyRules {
    private val junkExtensions = setOf("tmp", "temp", "log", "bak", "chk", "cache", "dmp")
    private val neverAutoDeleteExtensions = setOf(
        "jpg", "jpeg", "png", "webp", "heic", "raw", "dng",
        "mp4", "mkv", "mov", "avi", "3gp",
        "mp3", "wav", "m4a", "aac", "ogg", "flac",
        "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt",
        "apk", "aab", "xapk", "db", "sqlite", "sqlite3", "db-wal", "db-shm"
    )
    private val protectedPathSegments = listOf(
        "/Android/data",
        "/Android/obb",
        "/DCIM",
        "/Pictures",
        "/Movies",
        "/Music",
        "/Documents",
        "/MIUI/.globalConfig",
        "/System"
    )

    fun isProtectedPath(path: String): Boolean {
        val normalized = path.replace('\\', '/')
        return protectedPathSegments.any { normalized.contains(it, ignoreCase = true) }
    }

    fun isProtectedFileName(name: String): Boolean {
        if (name.startsWith(".")) return true
        val ext = name.substringAfterLast('.', "").lowercase()
        return ext in neverAutoDeleteExtensions
    }

    fun isEligibleJunkFile(name: String, path: String, sizeBytes: Long): Boolean {
        if (sizeBytes < 0L) return false
        if (name.startsWith(".")) return false
        if (isProtectedPath(path)) return false
        val ext = name.substringAfterLast('.', "").lowercase()
        if (ext in neverAutoDeleteExtensions) return false
        if (ext in junkExtensions) return true
        if (name.equals("thumbs.db", ignoreCase = true)) return true
        return false
    }
}

class MediaAndSafScannerEngine(private val context: Context) {

    suspend fun scanAll(
        safTreeUri: Uri?,
        includeAppCacheDir: Boolean = true,
        onProgress: (String) -> Unit = {}
    ): ScanSnapshot = withContext(Dispatchers.IO) {
        val junkCandidates = mutableListOf<ScannableFileItem>()
        val mediaItems = mutableListOf<ScannableFileItem>()
        val emptyFolders = mutableListOf<EmptyFolderItem>()
        var totalScanned = 0

        if (includeAppCacheDir) {
            onProgress("Scanning app internal cache...")
            context.cacheDir.walkTopDown().forEach { file ->
                coroutineContext.ensureActive()
                if (file.isFile && !file.name.startsWith(".")) {
                    totalScanned++
                    junkCandidates.add(
                        ScannableFileItem(
                            id = "appcache:${file.absolutePath}",
                            name = file.name,
                            pathOrDisplayLocation = "App Cache / ${file.name}",
                            sizeBytes = file.length(),
                            lastModifiedMillis = file.lastModified(),
                            mimeType = "application/octet-stream",
                            category = FileCategory.TEMP_JUNK,
                            contentUri = Uri.fromFile(file),
                            isSafDocument = false,
                            isSelected = true
                        )
                    )
                }
            }
        }

        onProgress("Scanning MediaStore images, videos, audio, and documents...")
        val queriedMedia = queryMediaStoreSafe()
        totalScanned += queriedMedia.size
        mediaItems.addAll(queriedMedia)

        if (safTreeUri != null) {
            onProgress("Scanning user-granted SAF folder...")
            val rootDoc = DocumentFile.fromTreeUri(context, safTreeUri)
            if (rootDoc != null && rootDoc.exists() && rootDoc.isDirectory) {
                scanDocumentTree(
                    dir = rootDoc,
                    relativePath = rootDoc.name ?: "Selected Folder",
                    junkOut = junkCandidates,
                    mediaOut = mediaItems,
                    emptyFoldersOut = emptyFolders,
                    onFileVisited = { totalScanned++ }
                )
            }
        }

        onProgress("Computing SHA-256 digests for potential duplicates...")
        val duplicateGroups = detectDuplicates(mediaItems)

        val largeFiles = mediaItems
            .filter { it.sizeBytes >= 10L * 1024L * 1024L }
            .sortedByDescending { it.sizeBytes }

        val estimatedBytes = junkCandidates.sumOf { it.sizeBytes }

        ScanSnapshot(
            junkFiles = junkCandidates.sortedByDescending { it.sizeBytes },
            duplicateGroups = duplicateGroups,
            largeFiles = largeFiles,
            emptyFolders = emptyFolders,
            totalScannedCount = totalScanned,
            estimatedRemovableBytes = estimatedBytes,
            scanInterrupted = false
        )
    }

    private suspend fun scanDocumentTree(
        dir: DocumentFile,
        relativePath: String,
        junkOut: MutableList<ScannableFileItem>,
        mediaOut: MutableList<ScannableFileItem>,
        emptyFoldersOut: MutableList<EmptyFolderItem>,
        onFileVisited: () -> Unit
    ) {
        coroutineContext.ensureActive()
        if (StorageSafetyRules.isProtectedPath("/$relativePath")) return

        val children = dir.listFiles()
        if (children.isEmpty()) {
            val folderName = dir.name ?: ""
            if (folderName.isNotBlank() && !folderName.startsWith(".") && dir.parentFile != null) {
                emptyFoldersOut.add(
                    EmptyFolderItem(
                        id = dir.uri.toString(),
                        name = folderName,
                        displayPath = relativePath,
                        documentUri = dir.uri,
                        isSelected = false
                    )
                )
            }
            return
        }

        for (child in children) {
            coroutineContext.ensureActive()
            val childName = child.name ?: continue
            if (childName.startsWith(".")) continue
            val childPath = "$relativePath/$childName"

            if (child.isDirectory) {
                scanDocumentTree(child, childPath, junkOut, mediaOut, emptyFoldersOut, onFileVisited)
            } else if (child.isFile) {
                onFileVisited()
                val size = child.length()
                val mime = child.type ?: "application/octet-stream"
                val category = classifyMimeOrExtension(childName, mime)
                val item = ScannableFileItem(
                    id = child.uri.toString(),
                    name = childName,
                    pathOrDisplayLocation = childPath,
                    sizeBytes = size,
                    lastModifiedMillis = child.lastModified(),
                    mimeType = mime,
                    category = category,
                    contentUri = child.uri,
                    isSafDocument = true,
                    isSelected = false
                )

                if (StorageSafetyRules.isEligibleJunkFile(childName, "/$childPath", size)) {
                    junkOut.add(item.copy(category = FileCategory.TEMP_JUNK, isSelected = false))
                } else {
                    mediaOut.add(item)
                }
            }
        }
    }

    private suspend fun queryMediaStoreSafe(): List<ScannableFileItem> = withContext(Dispatchers.IO) {
        val items = mutableListOf<ScannableFileItem>()
        val collection = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL)
        } else {
            MediaStore.Files.getContentUri("external")
        }

        val projection = arrayOf(
            MediaStore.Files.FileColumns._ID,
            MediaStore.Files.FileColumns.DISPLAY_NAME,
            MediaStore.Files.FileColumns.SIZE,
            MediaStore.Files.FileColumns.DATE_MODIFIED,
            MediaStore.Files.FileColumns.MIME_TYPE,
            MediaStore.Files.FileColumns.MEDIA_TYPE
        )

        val selection = "${MediaStore.Files.FileColumns.SIZE} > 0 AND ${MediaStore.Files.FileColumns.MEDIA_TYPE} != ${MediaStore.Files.FileColumns.MEDIA_TYPE_NONE}"

        try {
            context.contentResolver.query(
                collection,
                projection,
                selection,
                null,
                "${MediaStore.Files.FileColumns.SIZE} DESC"
            )?.use { cursor ->
                val idCol = cursor.getColumnIndexOrThrow(MediaStore.Files.FileColumns._ID)
                val nameCol = cursor.getColumnIndexOrThrow(MediaStore.Files.FileColumns.DISPLAY_NAME)
                val sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Files.FileColumns.SIZE)
                val modCol = cursor.getColumnIndexOrThrow(MediaStore.Files.FileColumns.DATE_MODIFIED)
                val mimeCol = cursor.getColumnIndexOrThrow(MediaStore.Files.FileColumns.MIME_TYPE)
                val mediaTypeCol = cursor.getColumnIndexOrThrow(MediaStore.Files.FileColumns.MEDIA_TYPE)

                while (cursor.moveToNext()) {
                    coroutineContext.ensureActive()
                    val id = cursor.getLong(idCol)
                    val name = cursor.getString(nameCol) ?: continue
                    if (name.startsWith(".")) continue
                    val size = cursor.getLong(sizeCol)
                    val modSec = cursor.getLong(modCol)
                    val mime = cursor.getString(mimeCol) ?: "application/octet-stream"
                    val mediaType = cursor.getInt(mediaTypeCol)

                    val uri = when (mediaType) {
                        MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE ->
                            ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id)
                        MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO ->
                            ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, id)
                        MediaStore.Files.FileColumns.MEDIA_TYPE_AUDIO ->
                            ContentUris.withAppendedId(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, id)
                        else -> ContentUris.withAppendedId(collection, id)
                    }

                    val category = classifyMimeOrExtension(name, mime)
                    items.add(
                        ScannableFileItem(
                            id = "ms:$id",
                            name = name,
                            pathOrDisplayLocation = "MediaStore / ${category.name.lowercase()} / $name",
                            sizeBytes = size,
                            lastModifiedMillis = modSec * 1000L,
                            mimeType = mime,
                            category = category,
                            contentUri = uri,
                            isSafDocument = false,
                            isSelected = false
                        )
                    )
                }
            }
        } catch (_: SecurityException) {
            // Permission not granted; return empty safely without crashing
        }

        items
    }

    suspend fun detectDuplicates(items: List<ScannableFileItem>): List<DuplicateGroup> =
        withContext(Dispatchers.IO) {
            val sizeBuckets = items
                .filter { it.sizeBytes > 0L }
                .groupBy { it.sizeBytes }
                .filterValues { it.size > 1 }

            val groups = mutableListOf<DuplicateGroup>()
            for ((size, candidates) in sizeBuckets) {
                coroutineContext.ensureActive()
                val hashMap = mutableMapOf<String, MutableList<ScannableFileItem>>()
                for (candidate in candidates) {
                    coroutineContext.ensureActive()
                    val sha256 = computeSha256(candidate.contentUri) ?: continue
                    hashMap.getOrPut(sha256) { mutableListOf() }.add(candidate)
                }
                for ((hash, matches) in hashMap) {
                    if (matches.size > 1) {
                        // Keep first copy unselected by default for safety
                        val safeItems = matches.mapIndexed { index, item ->
                            item.copy(isSelected = index > 0)
                        }
                        groups.add(
                            DuplicateGroup(
                                sha256 = hash,
                                fileSizeBytes = size,
                                category = safeItems.first().category,
                                items = safeItems
                            )
                        )
                    }
                }
            }
            groups.sortedByDescending { it.fileSizeBytes * (it.items.size - 1) }
        }

    fun computeSha256(uri: Uri): String? {
        return try {
            val digest = MessageDigest.getInstance("SHA-256")
            val buffer = ByteArray(64 * 1024)
            context.contentResolver.openInputStream(uri)?.use { input ->
                var read = input.read(buffer)
                while (read != -1) {
                    digest.update(buffer, 0, read)
                    read = input.read(buffer)
                }
            } ?: return null
            digest.digest().joinToString("") { "%02x".format(it) }
        } catch (_: Exception) {
            null
        }
    }

    fun buildMediaStoreDeleteRequest(uris: List<Uri>): PendingIntent? {
        if (uris.isEmpty()) return null
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            MediaStore.createDeleteRequest(context.contentResolver, uris)
        } else {
            null
        }
    }

    suspend fun deleteSafAndAppCacheItems(items: List<ScannableFileItem>): DeletionExecutionResult =
        withContext(Dispatchers.IO) {
            var deletedCount = 0
            var deletedBytes = 0L
            var skippedCount = 0
            var failedCount = 0

            for (item in items) {
                coroutineContext.ensureActive()
                if (item.isSafDocument) {
                    try {
                        val doc = DocumentFile.fromSingleUri(context, item.contentUri)
                        if (doc != null && doc.exists() && doc.delete()) {
                            deletedCount++
                            deletedBytes += item.sizeBytes
                        } else {
                            failedCount++
                        }
                    } catch (_: SecurityException) {
                        failedCount++
                    }
                } else if (item.contentUri.scheme == "file") {
                    val file = item.contentUri.path?.let { java.io.File(it) }
                    if (file != null && file.exists() && file.delete()) {
                        deletedCount++
                        deletedBytes += item.sizeBytes
                    } else {
                        failedCount++
                    }
                } else {
                    skippedCount++
                }
            }
            DeletionExecutionResult(deletedCount, deletedBytes, skippedCount, failedCount)
        }

    suspend fun deleteEmptyFolders(folders: List<EmptyFolderItem>): Pair<Int, Int> =
        withContext(Dispatchers.IO) {
            var deleted = 0
            var failed = 0
            for (folder in folders) {
                coroutineContext.ensureActive()
                try {
                    val doc = DocumentFile.fromTreeUri(context, folder.documentUri)
                        ?: DocumentFile.fromSingleUri(context, folder.documentUri)
                    if (doc != null && doc.isDirectory && doc.listFiles().isEmpty() && doc.delete()) {
                        deleted++
                    } else {
                        failed++
                    }
                } catch (_: Exception) {
                    failed++
                }
            }
            deleted to failed
        }

    private fun classifyMimeOrExtension(name: String, mime: String): FileCategory {
        val ext = name.substringAfterLast('.', "").lowercase()
        return when {
            mime.startsWith("image/") || ext in setOf("jpg", "jpeg", "png", "webp", "heic") -> FileCategory.IMAGE
            mime.startsWith("video/") || ext in setOf("mp4", "mkv", "mov", "avi") -> FileCategory.VIDEO
            mime.startsWith("audio/") || ext in setOf("mp3", "wav", "m4a", "aac", "ogg") -> FileCategory.AUDIO
            mime.startsWith("application/pdf") || ext in setOf("pdf", "doc", "docx", "txt", "xls", "xlsx") -> FileCategory.DOCUMENT
            else -> FileCategory.OTHER
        }
    }
}

data class DeletionExecutionResult(
    val deletedFiles: Int,
    val actualBytesDeleted: Long,
    val skippedFiles: Int,
    val failedOperations: Int
)
