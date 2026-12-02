package com.margelo.nitro.permissions

import com.margelo.nitroui.runtime.NitroActivity
import com.margelo.nitroui.runtime.NitroActivityInitializer

/** Registered through `nitroUI.android.activityInitializer` in package.json. Runs for every Activity instance. */
object PermissionsActivityInitializer : NitroActivityInitializer {
  override fun onCreate(activity: NitroActivity) {
    PermissionsHost.attach(activity)
  }
}
