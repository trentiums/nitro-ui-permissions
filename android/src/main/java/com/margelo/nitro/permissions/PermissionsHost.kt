package com.margelo.nitro.permissions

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
 * The launcher is registered under a fixed key, so a result that arrives while the Activity is
 * being recreated is delivered to the new instance's callback.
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

  val activity: ComponentActivity? get() = activityRef?.get()

  fun attach(activity: ComponentActivity) {
    activityRef = WeakReference(activity)
    // Must be called before the Activity is STARTED; NitroActivity runs initializers in onCreate.
    launcher = activity.activityResultRegistry.register(
      KEY, ActivityResultContracts.RequestMultiplePermissions()
    ) { result -> onResult(result) }
    activity.lifecycle.addObserver(object : DefaultLifecycleObserver {
      override fun onDestroy(owner: LifecycleOwner) {
        launcher?.unregister()
        launcher = null
        if (activity.isFinishing) failAll("Activity finished while a permission request was pending")
        // Otherwise the Activity is being recreated: keep inFlight, the new instance receives the result.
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
