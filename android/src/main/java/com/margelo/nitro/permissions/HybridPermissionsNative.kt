package com.margelo.nitro.permissions

import android.app.AlarmManager
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import com.margelo.nitro.core.Promise

/**
 * Port of react-native-permissions' RNPermissionsModuleImpl.kt (MIT, Copyright (c) 2019 Mathieu Acthernoene),
 * decoupled from the React bridge. See UPSTREAM.md.
 */
class HybridPermissionsNative : HybridPermissionsNativeSpec() {
  private val main = Handler(Looper.getMainLooper())

  companion object : HybridPermissionsNativeSpec.Companion {
    override fun constructor() = HybridPermissionsNative()

    private const val GRANTED = "granted"
    private const val DENIED = "denied"
    private const val BLOCKED = "blocked"
    private const val UNAVAILABLE = "unavailable"
    private const val POST_NOTIFICATIONS = "android.permission.POST_NOTIFICATIONS"
    private const val READ_MEDIA_IMAGES = "android.permission.READ_MEDIA_IMAGES"
    private const val READ_MEDIA_VIDEO = "android.permission.READ_MEDIA_VIDEO"
    private const val READ_MEDIA_VISUAL_USER_SELECTED = "android.permission.READ_MEDIA_VISUAL_USER_SELECTED"

    // Permissions not listed here exist on every supported API level (26+).
    private val minimumApi = mapOf(
      "android.permission.ACCEPT_HANDOVER" to 28,
      "android.permission.ACCESS_MEDIA_LOCATION" to 29,
      "android.permission.BODY_SENSORS_BACKGROUND" to 33,
      "android.permission.UWB_RANGING" to 31,
      "android.permission.ACTIVITY_RECOGNITION" to 29,
      "android.permission.ACCESS_BACKGROUND_LOCATION" to 29,
      "android.permission.BLUETOOTH_ADVERTISE" to 31,
      "android.permission.BLUETOOTH_CONNECT" to 31,
      "android.permission.BLUETOOTH_SCAN" to 31,
      "android.permission.NEARBY_WIFI_DEVICES" to 33,
      POST_NOTIFICATIONS to 33,
      "android.permission.READ_MEDIA_AUDIO" to 33,
      READ_MEDIA_IMAGES to 33,
      READ_MEDIA_VIDEO to 33,
      READ_MEDIA_VISUAL_USER_SELECTED to 34,
    )
  }

  private val context: Context
    get() = PermissionsHost.activity?.applicationContext
      ?: throw IllegalStateException("E_INVALID_ACTIVITY: Permissions are not attached to an Activity.")

  private fun isAvailable(permission: String): Boolean =
    (permission.startsWith("android.") || permission.startsWith("com.android")) &&
      Build.VERSION.SDK_INT >= (minimumApi[permission] ?: 1)

  private fun isGranted(permission: String) =
    context.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED

  /** Non-prompting status. Android cannot tell "never asked" from "denied permanently" here. */
  private fun statusOf(permission: String): String = when {
    !isAvailable(permission) -> UNAVAILABLE
    isGranted(permission) -> GRANTED
    // Android 14 partial photo access: the user granted "selected photos" only.
    (permission == READ_MEDIA_IMAGES || permission == READ_MEDIA_VIDEO) &&
      Build.VERSION.SDK_INT >= 34 && isGranted(READ_MEDIA_VISUAL_USER_SELECTED) -> "limited"
    else -> DENIED
  }

  /** Request one batch, resolving each permission after the prompt. Runs the callback on the main thread. */
  private fun requestBatch(permissions: List<String>, done: (Result<Map<String, String>>) -> Unit) {
    val output = LinkedHashMap<String, String>()
    val toAsk = ArrayList<String>()
    for (permission in permissions.distinct().filter { it.isNotBlank() }) {
      val current = statusOf(permission)
      if (current == DENIED) toAsk.add(permission) else output[permission] = current
    }
    if (toAsk.isEmpty()) return done(Result.success(output))
    PermissionsHost.request(toAsk) { result ->
      result.fold(
        onSuccess = { grants ->
          val activity = PermissionsHost.activity
          for (permission in toAsk) {
            output[permission] = when {
              grants[permission] == true -> GRANTED
              // Re-evaluate, so a partial grant (Android 14 photos) is reported as limited.
              statusOf(permission) == "limited" -> "limited"
              // Upstream semantics: no rationale after a denial means "don't ask again".
              activity?.shouldShowRequestPermissionRationale(permission) == true -> DENIED
              else -> BLOCKED
            }
          }
          done(Result.success(output))
        },
        onFailure = { done(Result.failure(it)) },
      )
    }
  }

  private fun <T> promise(block: (Promise<T>) -> Unit): Promise<T> {
    val promise = Promise<T>()
    try { block(promise) } catch (e: Throwable) { promise.reject(e) }
    return promise
  }

  override fun check(permission: String): Promise<String> =
    promise { it.resolve(statusOf(permission)) }

  override fun request(permission: String): Promise<String> = promise { promise ->
    requestBatch(listOf(permission)) { result ->
      result.fold({ promise.resolve(it[permission] ?: UNAVAILABLE) }, { promise.reject(it) })
    }
  }

  override fun checkMultiple(permissions: Array<String>): Promise<Map<String, String>> = promise { promise ->
    promise.resolve(permissions.filter { it.isNotBlank() }.distinct().associateWith { statusOf(it) })
  }

  override fun requestMultiple(permissions: Array<String>): Promise<Map<String, String>> = promise { promise ->
    requestBatch(permissions.toList()) { result ->
      result.fold({ promise.resolve(it) }, { promise.reject(it) })
    }
  }

  // Android 13+ gates notifications behind POST_NOTIFICATIONS; older versions use the app-level switch.
  private fun notificationsEnabled(): Boolean {
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    return manager.areNotificationsEnabled()
  }

  override fun checkNotifications(): Promise<NativeNotificationsResult> = promise { promise ->
    val status = if (Build.VERSION.SDK_INT >= 33) statusOf(POST_NOTIFICATIONS)
    else if (notificationsEnabled()) GRANTED else DENIED
    promise.resolve(NativeNotificationsResult(status, emptyMap()))
  }

  override fun requestNotifications(options: Array<String>): Promise<NativeNotificationsResult> = promise { promise ->
    if (Build.VERSION.SDK_INT >= 33) {
      requestBatch(listOf(POST_NOTIFICATIONS)) { result ->
        result.fold(
          { promise.resolve(NativeNotificationsResult(it[POST_NOTIFICATIONS] ?: UNAVAILABLE, emptyMap())) },
          { promise.reject(it) },
        )
      }
    } else {
      // No runtime prompt exists below Android 13 (upstream reports blocked when disabled).
      promise.resolve(NativeNotificationsResult(if (notificationsEnabled()) GRANTED else BLOCKED, emptyMap()))
    }
  }

  override fun openSettings(type: String): Promise<Unit> = promise { promise ->
    val packageName = context.packageName
    val intent = when {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && type == "alarms" -> Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM)
        .setData(Uri.parse("package:$packageName"))
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && type == "fullscreen" ->
        Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT).setData(Uri.parse("package:$packageName"))
      type == "notifications" -> Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
        .putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
      else -> Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).setData(Uri.parse("package:$packageName"))
    }.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    context.startActivity(intent)
    promise.resolve(Unit)
  }

  override fun canScheduleExactAlarms(): Promise<Boolean> = promise { promise ->
    promise.resolve(
      Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
        (context.getSystemService(Context.ALARM_SERVICE) as AlarmManager).canScheduleExactAlarms()
    )
  }

  override fun canUseFullScreenIntent(): Promise<Boolean> = promise { promise ->
    promise.resolve(
      Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE ||
        (context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).canUseFullScreenIntent()
    )
  }

  private fun <T> iosOnly(version: Int): Promise<T> =
    promise { it.reject(UnsupportedOperationException("Only supported by iOS $version and above")) }

  override fun checkLocationAccuracy(): Promise<String> = iosOnly(14)
  override fun requestLocationAccuracy(purposeKey: String): Promise<String> = iosOnly(14)
  override fun openPhotoPicker(): Promise<Unit> = iosOnly(14)
  override fun openContactPicker(): Promise<Unit> = iosOnly(18)

  override fun shouldShowRequestRationale(permission: String): Promise<Boolean> = promise { promise ->
    main.post {
      try {
        val activity = PermissionsHost.activity
          ?: throw IllegalStateException("E_INVALID_ACTIVITY: Permissions are not attached to an Activity.")
        promise.resolve(activity.shouldShowRequestPermissionRationale(permission))
      } catch (e: Throwable) {
        promise.reject(e)
      }
    }
  }
}
