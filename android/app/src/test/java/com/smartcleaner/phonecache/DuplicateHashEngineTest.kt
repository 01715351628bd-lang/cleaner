package com.smartcleaner.phonecache

import com.smartcleaner.phonecache.domain.engine.StorageSafetyRules
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class DuplicateHashEngineTest {

    @Test
    fun protectedPaths_areAlwaysExcludedFromJunkDeletion() {
        assertTrue(StorageSafetyRules.isProtectedPath("/storage/emulated/0/DCIM/Camera/IMG_2026.jpg"))
        assertTrue(StorageSafetyRules.isProtectedPath("/storage/emulated/0/Android/data/com.whatsapp/cache"))
        assertTrue(StorageSafetyRules.isProtectedPath("/storage/emulated/0/Documents/Contract.pdf"))
        assertFalse(StorageSafetyRules.isProtectedPath("/storage/emulated/0/Download/temp_logs"))
    }

    @Test
    fun personalMediaAndApkAndDb_areNeverEligibleAsAutoJunk() {
        assertFalse(StorageSafetyRules.isEligibleJunkFile("photo.jpg", "/Download/photo.jpg", 4096))
        assertFalse(StorageSafetyRules.isEligibleJunkFile("backup.apk", "/Download/backup.apk", 20_000_000))
        assertFalse(StorageSafetyRules.isEligibleJunkFile("msgstore.db", "/Download/msgstore.db", 1_000_000))
        assertFalse(StorageSafetyRules.isEligibleJunkFile(".nomedia", "/Download/.nomedia", 0))
    }

    @Test
    fun tempAndLogFilesInNonProtectedDirs_areEligibleJunk() {
        assertTrue(StorageSafetyRules.isEligibleJunkFile("crash_dump.log", "/Download/crash_dump.log", 2048))
        assertTrue(StorageSafetyRules.isEligibleJunkFile("export.tmp", "/Download/export.tmp", 51200))
        assertTrue(StorageSafetyRules.isEligibleJunkFile("Thumbs.db", "/Download/Thumbs.db", 12288))
    }
}
