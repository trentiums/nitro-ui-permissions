package com.margelo.nitro.permissions

import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import java.lang.ref.WeakReference

/**
 * Owns the Activity Result launcher and serializes runtime-permission requests so two system
 * dialogs never overlap. All state is touched on the main thread only.
 *
 * NitroActivity calls `super.onCreate(null)`, so AndroidX never restores the Activity Result
 * registry after recreation and a pending result would be dropped. The registry state is therefore
 * carried over in memory (the process and JS runtime survive recreation).
 */
object PermissionsHost {
  private const val KEY = "nitro-ui-permissions"
  private val main = Handler(Looper.getMainLooper())

  private class Pending(
    val permissions: List<String>,
    val done: (Result<Map<String, Boolean>>) -> Unit,
  )

  private var activityRef: WeakReference<ComponentActivity>? = null
  private var launcher: ActivityResultLauncher<Array<String>>? = null
  private val queue = ArrayDeque<Pending>()
  private var inFlight: Pending? = null
  private var registryState: Bundle? = null

  val activity: ComponentActivity? get() = activityRef?.get()

  fun attach(activity: ComponentActivity) {
    activityRef = WeakReference(activity)
    // Restore before register(), so the fixed key gets back the request code of the open dialog.
    registryState?.let { activity.activityResultRegistry.onRestoreInstanceState(it) }
    registryState = null
    // Must be called before the Activity is STARTED; NitroActivity runs initializers in onCreate.
    launcher = activity.activityResultRegistry.register(
      KEY, ActivityResultContracts.RequestMultiplePermissions()
    ) { result -> onResult(result) }
    activity.lifecycle.addObserver(object : DefaultLifecycleObserver {
      override fun onDestroy(owner: LifecycleOwner) {
        if (!activity.isFinishing && inFlight != null) {
          registryState = Bundle().also { activity.activityResultRegistry.onSaveInstanceState(it) }
        }
        launcher?.unregister()
        launcher = null
        if (activity.isFinishing) failAll("Activity finished while a permission request was pending")
        // Otherwise the Activity is being recreated: keep inFlight for the new instance.
      }
    })
    main.post { pump() }
  }

  /** Requests [permissions] (already filtered to ones that need a prompt). Callback runs on the main thread. */
  fun request(permissions: List<String>, done: (Result<Map<String, Boolean>>) -> Unit) {
    main.post {
      queue.addLast(Pending(permissions, done))
      pump()
    }
  }

  private fun pump() {
    if (inFlight != null) return
    val next = queue.removeFirstOrNull() ?: return
    val launcher = launcher
    if (launcher == null || activity == null) {
      next.done(Result.failure(IllegalStateException(
        "E_INVALID_ACTIVITY: Tried to use permissions API while not attached to an Activity.")))
      main.post { pump() }
      return
    }
    inFlight = next
    launcher.launch(next.permissions.toTypedArray())
  }

  private fun onResult(result: Map<String, Boolean>) {
    val pending = inFlight ?: return
    inFlight = null
    pending.done(Result.success(result))
    pump()
  }

  private fun failAll(message: String) {
    val error = IllegalStateException("E_INVALID_ACTIVITY: $message")
    inFlight?.done?.invoke(Result.failure(error))
    inFlight = null
    while (queue.isNotEmpty()) queue.removeFirst().done(Result.failure(error))
  }
}
