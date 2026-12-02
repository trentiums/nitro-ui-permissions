# nitro-ui-permissions

Native iOS and Android permissions for [NitroUI](https://nitro-ui.com), with the API of [react-native-permissions](https://github.com/zoontek/react-native-permissions). No React Native or Expo runtime.

**[Read the documentation →](https://trentiums.github.io/nitro-ui-permissions/)**

| iOS | Android |
| :---: | :---: |
| <img src="https://raw.githubusercontent.com/trentiums/nitro-ui-permissions/main/docs/demo-ios.gif" width="280" alt="Example app requesting permissions on an iOS simulator"> | <img src="https://raw.githubusercontent.com/trentiums/nitro-ui-permissions/main/docs/demo-android.gif" width="280" alt="Example app requesting permissions on an Android emulator"> |

*The [example app](example/) on an iOS simulator and an Android 17 emulator.*

> **Status: early (0.2.0).** Tested on an iOS simulator, an iPhone and Android 13, 14 and 17 emulators. NitroUI itself is brand new and built on an alpha of Nitro. [TEST_REPORT.md](TEST_REPORT.md) has the test results.

## Features

- The permissions of react-native-permissions on iOS and Android; iOS handlers are opt-in
- `check` never prompts, and importing the package never prompts
- Requests are serialized, so system dialogs do not overlap
- Partial photo access reported as `limited`
- Android requests survive Activity recreation (rotation, font size changes)
- A missing iOS usage description rejects the promise instead of crashing the app
- Typed, and ships an [agent skill](#for-ai-coding-agents)

## Requirements

NitroUI 0.2.x, iOS 16+, Android 8.0+ (API 26).

## Installation

```sh
bun add nitro-ui-permissions
bun run nitro-ui prepare
```

Then add the configuration below and rebuild the native app.

## Configuration

The library never edits your app's configuration. Add only what you request.

### iOS: choose your permissions

Apple can reject an app that links a permission API without the matching usage string, so iOS handlers are opt-in. By default `Camera`, `Microphone`, `PhotoLibrary` and `LocationWhenInUse` are compiled (as in 0.1.0). To change that, create `ios/nitro-ui-permissions.json` with exactly what you use:

```json
{ "permissions": ["Camera", "Contacts"] }
```

```sh
bun run nitro-ui-permissions   # run from the app folder
bun run nitro-ui prepare
```

Run the first command again whenever you change the list or reinstall dependencies; adding it to your `postinstall` script before `nitro-ui prepare` does that. A permission that is not compiled reports `unavailable`.

> **Siri:** only add `Siri` if your app has the Siri entitlement. Without it iOS terminates the app as soon as the status is checked.
 Notifications are always available.

| Name in the list | `PERMISSIONS.IOS` | `Info.plist` key |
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

**Android**, in `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
<uses-permission android:name="android.permission.READ_MEDIA_VISUAL_USER_SELECTED" /> <!-- Android 14 partial access -->
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
```

An undeclared permission is denied by Android without a prompt.

## Usage

```ts
import { Platform } from 'nitro-ui-core'
import { check, request, openSettings, PERMISSIONS, RESULTS } from 'nitro-ui-permissions'

const camera = Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA

async function ensureCamera() {
  if ((await check(camera)) === RESULTS.GRANTED) return true

  const status = await request(camera)
  if (status === RESULTS.BLOCKED) {
    // Explain why in your own UI, then offer a button that calls openSettings().
  }
  return status === RESULTS.GRANTED
}
```

Several at once, and notifications:

```ts
import { requestMultiple, requestNotifications, PERMISSIONS } from 'nitro-ui-permissions'

const results = await requestMultiple([PERMISSIONS.IOS.CAMERA, PERMISSIONS.IOS.MICROPHONE])
results[PERMISSIONS.IOS.CAMERA] // 'granted' | 'blocked' | ...

const { status, settings } = await requestNotifications(['alert', 'badge', 'sound'])
```

## API

| Function | Returns | Notes |
| --- | --- | --- |
| `check(permission)` | `PermissionStatus` | Never prompts |
| `request(permission, rationale?)` | `PermissionStatus` | Prompts only if the OS can still show a dialog |
| `checkMultiple(permissions)` | `Record<permission, status>` | Never prompts |
| `requestMultiple(permissions)` | `Record<permission, status>` | Duplicates removed |
| `checkNotifications()` | `{ status, settings }` | `settings` is `{}` on Android |
| `requestNotifications(options?, rationale?)` | `{ status, settings }` | Prompts on iOS and Android 13+ |
| `openSettings(type?)` | `void` | `'application'` (default) or `'notifications'`; Android also `'alarms'`, `'fullscreen'` |
| `checkLocationAccuracy()` / `requestLocationAccuracy({ purposeKey })` | `'full' \| 'reduced'` | iOS; needs `LocationAccuracy` |
| `openPhotoPicker()` | `void` | iOS, limited photo access; needs `PhotoLibrary` |
| `openContactPicker()` | `void` | iOS 18+, limited contact access; needs `Contacts` |
| `canScheduleExactAlarms()`, `canUseFullScreenIntent()` | `boolean` | Android |

### Statuses

| `RESULTS` | Meaning |
| --- | --- |
| `GRANTED` | Allowed |
| `LIMITED` | Partially allowed (selected photos) |
| `DENIED` | Not granted; you can still call `request` |
| `BLOCKED` | The OS will not prompt again; only Settings can change it (see the Android caveat below) |
| `UNAVAILABLE` | Not supported on this device, OS version or release of this library, or restricted |

## Supported permissions

**iOS:** every permission in the table under [Configuration](#ios-choose-your-permissions), plus notifications.

**Android:** every `PERMISSIONS.ANDROID` constant, through one runtime-permission path. Declare it in your manifest and follow Android's rules; for example, request foreground location before `ACCESS_BACKGROUND_LOCATION`.

Permissions are run on an iOS simulator and Android emulators. Motion, Face ID, Bluetooth and StoreKit were run on a physical iPhone. [TEST_REPORT.md](TEST_REPORT.md) lists exactly what was run.

## Android behaviour to know about

- `check()` cannot tell "never asked" from "permanently denied": both are `denied`. Only `request()` reports `blocked`.
- Dismissing a first-time prompt (Back, or tapping outside) also returns `blocked`, although a later `request()` shows the dialog again. The OS reports both cases the same way, and react-native-permissions behaves likewise. Do not treat `blocked` as permanent without letting the user retry.
- Below Android 13 there is no photo permission under these names (`unavailable`) and no notification prompt.

## Migrating from react-native-permissions

1. Import from `nitro-ui-permissions`. Supported calls keep their signatures.
2. Replace object rationales (`{ title, message }`) with a function `() => Promise<boolean>` that shows your own UI.
3. Move your `setup_permissions` Podfile list into `ios/nitro-ui-permissions.json` and remove Expo config plugins.

## For AI coding agents

[`skills/nitro-ui-permissions/SKILL.md`](skills/nitro-ui-permissions/SKILL.md) teaches an agent how to install, configure and call this library correctly. Copy it into your app:

```sh
mkdir -p .agents/skills
cp -R node_modules/nitro-ui-permissions/skills/nitro-ui-permissions .agents/skills/
```

Use `.claude/skills/` instead for Claude Code.

## Example app

```sh
git clone https://github.com/trentiums/nitro-ui-permissions
cd nitro-ui-permissions && bun install
cd example && bun run ios      # or: bun run android
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Portions ported from react-native-permissions (MIT, © 2019 Mathieu Acthernoene); see [UPSTREAM.md](UPSTREAM.md).
