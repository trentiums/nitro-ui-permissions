---
name: nitro-ui-permissions
description: Use when a NitroUI app needs to check or request camera, microphone, photo library, location or notification permissions, open app settings, or migrate from react-native-permissions.
---

# nitro-ui-permissions

Permissions for standalone NitroUI apps (`nitro-ui-core` 0.2.x). Not for React Native or Expo apps; use react-native-permissions there.

## Install

```sh
bun add nitro-ui-permissions
bun run nitro-ui prepare
```

Opt-in permissions and the functions below need 0.2.0 or later; use 0.1.0+ at minimum; the `0.0.x` releases are empty placeholders.

Rebuild the native app afterwards.

## Native configuration (required, never added automatically)

Add only what the app requests, and tell the user what you added. Write usage strings that state the real reason.

**iOS handlers are opt-in.** Default: `Camera`, `Microphone`, `PhotoLibrary`, `LocationWhenInUse` (notifications always work). For anything else, list exactly what is used in `ios/nitro-ui-permissions.json`, then run `bun run nitro-ui-permissions && bun run nitro-ui prepare` from the app folder and rebuild. Rerun after reinstalling dependencies. A permission that is not listed returns `unavailable`. Never enable `Siri` unless the app has the Siri entitlement: even `check` terminates the app without it.

| Name in the list | Constant | `Info.plist` key |
| --- | --- | --- |
| `AppTrackingTransparency` | `APP_TRACKING_TRANSPARENCY` | NSUserTrackingUsageDescription |
| `Bluetooth` | `BLUETOOTH` | NSBluetoothAlwaysUsageDescription |
| `Calendars` | `CALENDARS` | NSCalendarsFullAccessUsageDescription |
| `CalendarsWriteOnly` | `CALENDARS_WRITE_ONLY` | NSCalendarsWriteOnlyAccessUsageDescription |
| `Camera` | `CAMERA` | NSCameraUsageDescription |
| `Contacts` | `CONTACTS` | NSContactsUsageDescription |
| `FaceID` | `FACE_ID` | NSFaceIDUsageDescription |
| `LocationAccuracy` | `(location accuracy functions)` | NSLocationTemporaryUsageDescriptionDictionary |
| `LocationAlways` | `LOCATION_ALWAYS` | NSLocationAlwaysAndWhenInUseUsageDescription and NSLocationWhenInUseUsageDescription |
| `LocationWhenInUse` | `LOCATION_WHEN_IN_USE` | NSLocationWhenInUseUsageDescription |
| `MediaLibrary` | `MEDIA_LIBRARY` | NSAppleMusicUsageDescription |
| `Microphone` | `MICROPHONE` | NSMicrophoneUsageDescription |
| `Motion` | `MOTION` | NSMotionUsageDescription |
| `PhotoLibrary` | `PHOTO_LIBRARY` | NSPhotoLibraryUsageDescription |
| `PhotoLibraryAddOnly` | `PHOTO_LIBRARY_ADD_ONLY` | NSPhotoLibraryAddUsageDescription |
| `Reminders` | `REMINDERS` | NSRemindersFullAccessUsageDescription |
| `Siri` | `SIRI` | NSSiriUsageDescription (plus the Siri entitlement) |
| `SpeechRecognition` | `SPEECH_RECOGNITION` | NSSpeechRecognitionUsageDescription |
| `StoreKit` | `STOREKIT` | NSAppleMusicUsageDescription |

**Android:** declare each requested `android.permission.*` in `AndroidManifest.xml` (microphone is `RECORD_AUDIO`; notifications `POST_NOTIFICATIONS`; Android 14 partial photos `READ_MEDIA_VISUAL_USER_SELECTED`). Request foreground location before background location.

## API

```ts
import { Platform } from 'nitro-ui-core'
import {
  check, request, checkMultiple, requestMultiple,
  checkNotifications, requestNotifications, openSettings,
  PERMISSIONS, RESULTS,
} from 'nitro-ui-permissions'

const camera = Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA
const status = await request(camera) // 'granted' | 'limited' | 'denied' | 'blocked' | 'unavailable'
const results = await requestMultiple([camera]) // Record<permission, status>
const { status: push } = await requestNotifications(['alert', 'badge', 'sound'])
await openSettings() // or openSettings('notifications')
```

Android microphone is `RECORD_AUDIO`; precise location is `ACCESS_FINE_LOCATION`.
Notifications use the `*Notifications` functions on both platforms.

iOS only: `checkLocationAccuracy()`, `requestLocationAccuracy({ purposeKey })`, `openPhotoPicker()`, `openContactPicker()` (iOS 18+). Android only: `canScheduleExactAlarms()`, `canUseFullScreenIntent()`. Calling one on the other platform rejects, so guard with `Platform.OS`.

## Rules

1. Request in response to a user action, right before the feature needs it. Use `check` on startup; it never prompts.
2. Treat `granted` and `limited` as usable for photos.
3. On Android, `check` returns `denied` even when permanently denied. Keep the last `request` result if you need to show "blocked".
4. Android returns `blocked` when a first prompt is merely dismissed. Offer both a retry (`request`) and a Settings button.
5. There is no app-resume event in this library. Re-run `check` when the user refreshes or the screen is shown again.
6. `rationale` is `() => Promise<boolean>`, not an object. It is only called on Android when the OS recommends explaining.
7. Errors: `E_MISSING_USAGE_DESCRIPTION` (add the Info.plist key), `E_INVALID_ACTIVITY` (no Android Activity attached).

## Maturity

Siri, motion, Face ID, Bluetooth and StoreKit prompts on iOS have only been build-tested. Tell the user to test them.

## Verify

Build both platforms, then test on a fresh install: `check` is `denied`, `request` shows the dialog, the result matches the choice.
