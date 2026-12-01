# Room Persistence
-keepclassmembers class * extends androidx.room.RoomDatabase {
    public <init>();
}
-keep @androidx.room.Entity class *
-keep @androidx.room.Dao interface *
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

# Kotlin Coroutines & DataStore
-keepnames class kotlinx.coroutines.internal.MainDispatcherFactory {}
-keepnames class kotlinx.coroutines.CoroutineExceptionHandler {}
-dontwarn kotlinx.coroutines.**
-dontwarn androidx.datastore.**

# AppCompat & Per-app Locale
-keep class androidx.appcompat.app.AppLocalesMetadataHolderService { *; }
