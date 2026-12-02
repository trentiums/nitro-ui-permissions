# Test report

Only items marked ✅ were actually run. Date: 2026-12-02.

| Check | Result |
| --- | --- |
| TypeScript typecheck (`tsc --noEmit`, strict) | ✅ pass |
| Unit tests (`bun test`, mocked native, 11 tests) | ✅ 11 pass |
| iOS build, Debug simulator (Xcode 27.2, via `nitro-ui ios --build-only`) | ✅ BUILD SUCCEEDED |
| Android build, Debug arm64-v8a (`nitro-ui android --build-only --abi arm64-v8a`, JDK 21, NDK per Gradle config) | ✅ BUILD SUCCESSFUL, APK produced |
| Example app launches and renders on iOS 26+ simulator (iPhone 17, Release) | ✅ |
| iOS flows on simulator (iPhone 17, iOS 26+, Release), driven by tapping the example app | ✅ see below |
| Android emulator flows (API 34, google_apis arm64, Release), driven with `adb` | ✅ see below |
| Android emulator flows (Android 17 / API 37.2, 16 KB pages, same APK) | ✅ see below |
| Android emulator flows (Android 13 / API 33, same APK) | ✅ see below |
| Packed tarball (0.1.0) into a fresh `create-nitro-ui@0.2.1` app | ✅ installs, `nitro-ui prepare` passes, Release builds for iOS simulator and Android arm64; iOS app ran and `check(CAMERA)` returned `denied`. Android fresh app built, not launched |
| No React Native / Expo in dependencies | ✅ none in the fresh app's `bun.lock` after installing the tarball |

Not covered by automated tests: OS prompts, revocation, partial photo grants, native request queueing and Activity recreation (checked manually, see the tables below). See the manual test checklist in CONTRIBUTING.md.

## Environment notes
- NitroUI needs Bun >= 1.3-ish (`Bun.JSONC`); built with Bun 1.4.5. Bun 1.2.5 fails in `nitro-ui prepare`.
- Android Gradle wrapper download failed from the JVM here (redirect hop timed out) while curl worked; the wrapper was pointed at a locally downloaded gradle-8.13 for this build. Environment issue, not library code.

## iOS simulator results (2026-12-02, manual taps via the example app)

| Scenario | Expected | Observed |
| --- | --- | --- |
| `check` x4 after `simctl privacy reset` | `denied` (not determined) | ✅ `denied` for camera, microphone, photos, location (`checkMultiple`) |
| Camera `request` -> Don't Allow | `blocked` | ✅ `blocked` |
| Camera `request` again while blocked | `blocked`, no second prompt | ✅ `blocked`, no prompt |
| Microphone `request` -> Allow | `granted` | ✅ `granted` |
| `requestMultiple` (camera, mic, photos, location): photos -> Limit Access (1 photo), location -> While Using | prompts one at a time; photos `limited`; location `granted` | ✅ prompts did not overlap; `{PHOTO_LIBRARY: limited, MICROPHONE: granted, CAMERA: blocked, LOCATION_WHEN_IN_USE: granted}` |
| `requestNotifications` -> Allow | `granted` + settings | ✅ `granted`, settings reported (alert, badge, sound, lockScreen, notificationCenter) |

Note: before the reset, a fresh simulator already reported all four as `granted` (pre-granted simulator state, not a library fault).

**Not yet exercised on iOS:** Location/Photos/Notifications "Don't Allow" paths, revocation in Settings while running, `openSettings`, missing `Info.plist` key (`E_MISSING_USAGE_DESCRIPTION`), iOS 16 to 25 behaviour.

## Android emulator results (2026-12-02, API 34, Release arm64, driven with `adb`)

| Scenario | Observed |
| --- | --- |
| `checkMultiple` on fresh install | ✅ all `denied` |
| Camera `request` -> Don't allow (first time) | ✅ `denied` |
| Camera `request` -> Don't allow (second time) | ✅ `blocked` |
| Camera `request` while blocked | ✅ `blocked`, no dialog |
| First prompt dismissed with Back or tap outside | ⚠️ `blocked`, although the OS will prompt again (same rule as upstream, see README) |
| `requestMultiple`: camera allow, location allow, microphone deny, photos "Select photos" (1) | ✅ one dialog at a time; `granted`, `granted`, `denied`, `limited` |
| `checkMultiple` afterwards | ✅ same four statuses |
| `checkNotifications` / `requestNotifications` -> Allow | ✅ `denied` then `granted` (`settings: {}`) |
| `openSettings()` | ✅ App info screen opened |
| `pm revoke` camera, relaunch, check | ✅ `denied` |
| Two separate `request` calls while no dialog is up yet | ✅ dialogs shown one after the other, both promises resolved |
| Activity recreated (font scale change) during a dialog, then answered | ❌ before fix: promise never resolved and all later requests hung. ✅ after fix: both resolve |

The recreation bug: `NitroActivity` calls `super.onCreate(null)`, so the Activity Result registry was never restored. Fixed in `PermissionsHost.kt`.

Two recreations during one dialog with a second request queued also resolved correctly. In some repetitions of that scripted run the second synthetic tap never reached the app (a logged run showed a single native `request()` call), so no second dialog appeared; this is a test-script limitation.

**Not yet exercised on Android:** API levels other than 33, 34 and 37.2 (including <33 notifications), "Don't keep activities", `openSettings('notifications' | 'alarms' | 'fullscreen')`, undeclared manifest permission.

## Android 17 emulator results (2026-12-02, API 37.2, `google_apis_ps16k` arm64, same Release APK)

| Scenario | Observed |
| --- | --- |
| Launch on a 16 KB page-size system; APK `zipalign -c -P 16` | ✅ launches; zip alignment passes |
| Fresh `checkMultiple`; camera deny twice, then request again | ✅ all `denied`; `denied`, `blocked`, `blocked` with no dialog |
| First prompt dismissed with Back | ⚠️ `blocked`, OS prompts again (as on API 34) |
| Tap outside the dialog | Dialog stays open (it dismissed on API 34) |
| `requestMultiple` with microphone denied and limited photos, then `checkMultiple` | ✅ `granted`, `denied`, `limited`, `granted` (camera, mic, photos, location) |
| Notifications check / request / check | ✅ `denied` -> `granted` |
| `openSettings()`; `pm revoke` camera | ✅ Settings opened; `denied` after revoke |
| Two overlapping `request` calls | ✅ sequential dialogs, both resolved |
| Font-scale recreation during a dialog | ✅ resolved; next request prompts |
| Screen rotation during a dialog, then "Only this time" | ✅ `granted`; next request prompts |

Not exercised: expiry of a one-time grant.

## Android 13 emulator results (2026-12-02, API 33, `google_apis` arm64, same Release APK)

| Scenario | Observed |
| --- | --- |
| Fresh `checkMultiple`; camera deny twice, then request again | ✅ all `denied`; `denied`, `blocked`, `blocked` with no dialog |
| First prompt dismissed with Back | ⚠️ `blocked`, OS prompts again |
| `requestMultiple`, microphone denied, others allowed | ✅ `granted`, `denied`, `granted`, `granted` (no partial photo option on API 33) |
| Notifications check / request / check | ✅ `denied` -> `granted` |
| `openSettings()`; `pm revoke` camera | ✅ App info opened; `denied` after revoke |
| Two overlapping `request` calls | ✅ sequential dialogs, both resolved |
| Font-scale recreation during a dialog, then a second request | ✅ both resolved |

Not exercised on API 33: rotation, "Only this time".

## Redesigned example app (2026-12-02, Release)

| Scenario | Observed |
| --- | --- |
| iOS simulator: camera allow, microphone deny, location, notifications from row buttons | ✅ `granted`, `blocked`, `granted`, `granted` (docs/demo-ios.gif) |
| Android 17 emulator: camera, microphone deny, photos, location, notifications | ✅ `granted`, `denied`, `granted`, `granted`, `granted` (docs/demo-android.gif) |
| Android 17 emulator, dark mode, "Allow all" | ✅ prompts one at a time, 5 of 5 allowed |
| iOS simulator, dark mode | ✅ renders (visual check) |

Not checked on the redesigned UI: "Allow all" on iOS, large font sizes, screen readers, tablets.

## CI

GitHub Actions runs typecheck, unit tests and an Android debug build. iOS is **not** built in CI: the project needs Xcode 27 and the `macos-26` runner offered at most 26.6. iOS builds are verified locally only.

## 0.2.0 (2026-12-02)

| Check | Result |
| --- | --- |
| Typecheck; unit tests | pass; 15 pass |
| iOS simulator build with all 20 handler names enabled | succeeded |
| iOS opt-in: custom list compiles only those flags; no file compiles the four defaults | verified from build logs |
| Android arm64 debug build | succeeded |
| Permissions and functions added in 0.2.0, iOS simulator and Android 17 emulator | run, see below |
| Packed 0.2.0 tarball in a fresh `create-nitro-ui@0.2.1` app with `["Camera", "Contacts"]` | setup command rewrote `Package.swift`; only those two flags compiled; iOS simulator showed `denied`, `denied`, `unavailable` (camera, contacts, microphone); Android Release build succeeded (not launched) |
| Example app (Release, all handlers) installed and launched on a physical iPhone 16 Pro | launched; permission results below |
| Packed 0.2.0 tarball in a fresh app (including the setup command) | not done |

### iOS simulator (iPhone 17, Release, manual taps)

| Scenario | Observed |
| --- | --- |
| Contacts: Select Contacts, one contact | `limited` |
| Calendars write-only, then full; reminders | `granted` each |
| Location always, answering "Allow While Using App" to the first prompt | `granted` (iOS provisional "always") |
| Add-only photos, media library, speech recognition, tracking | `granted` each |
| Motion, Face ID (no biometrics enrolled), Bluetooth, StoreKit | `unavailable` |
| `checkLocationAccuracy` / `requestLocationAccuracy` with location granted | `full` / `full` |
| `checkLocationAccuracy` before any location request | rejects `cannot_check_location_accuracy` |
| `openPhotoPicker` when photos is not limited | rejects `cannot_open_limited_picker` |
| `openContactPicker` with limited contacts, then confirm | picker opens (blank for a few seconds first), resolves on dismiss |

Not run: denial paths for these, Siri (needs the entitlement), motion, Face ID, Bluetooth and StoreKit prompts (run on the iPhone, below), the limited photo picker itself, reduced-accuracy upgrade.

### Physical iPhone 16 Pro (reported by the maintainer with screenshots, example app)

| Scenario | Observed |
| --- | --- |
| Contacts, both calendar levels, reminders, location always, add-only photos, media library, speech, motion, Face ID, Bluetooth, StoreKit | `granted` |
| App tracking transparency | `blocked` |
| `openContactPicker` / `openPhotoPicker` with full access | reject `cannot_open_limited_picker` (expected) |

Not run on the device: the limited pickers themselves.

### Android 17 emulator (API 37, Release, driven with `adb`)

| Scenario | Observed |
| --- | --- |
| Contacts, calendar, Bluetooth connect, activity recognition, phone state, send SMS | dialog, then `granted` |
| Nearby Wi-Fi devices after Bluetooth connect | `granted`, no dialog (same group) |
| Body sensors | `blocked`, no dialog (likely replaced by health permissions on this OS) |
| Background location: back out, then "Allow all the time" | `denied`, then `granted` |
| `canScheduleExactAlarms` / `canUseFullScreenIntent` | `false` / `true` |

Not run: denial paths for these, and these permissions on API 33 and 34.
