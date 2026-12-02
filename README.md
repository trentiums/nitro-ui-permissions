# nitro-ui-permissions

Native iOS and Android permissions for [NitroUI](https://nitro-ui.com), with the API of [react-native-permissions](https://github.com/zoontek/react-native-permissions). No React Native or Expo runtime.

| iOS | Android |
| :---: | :---: |
| <img src="https://raw.githubusercontent.com/trentiums/nitro-ui-permissions/main/docs/demo-ios.gif" width="280" alt="Example app requesting permissions on an iOS simulator"> | <img src="https://raw.githubusercontent.com/trentiums/nitro-ui-permissions/main/docs/demo-android.gif" width="280" alt="Example app requesting permissions on an Android emulator"> |

*The [example app](example/) on an iOS simulator and an Android 17 emulator.*

> **Status: early (0.1.0, not yet released to npm).** Tested on an iOS simulator and on Android 13, 14 and 17 emulators, **not yet on real devices**. NitroUI itself is brand new and built on an alpha of Nitro. [TEST_REPORT.md](TEST_REPORT.md) lists what was and was not tested.

## Features

- Camera, microphone, photos, foreground location and notifications
- `check` never prompts, and importing the package never prompts
- Requests are serialized, so system dialogs do not overlap
- Partial photo access reported as `limited`
- Android requests survive Activity recreation (rotation, font size changes)
- A missing iOS usage description rejects the promise instead of crashing the app
- Typed, and ships an [agent skill](#for-ai-coding-agents)

## Requirements

NitroUI 0.2.x, iOS 16+, Android 8.0+ (API 26).

## Installation

The npm package `nitro-ui-permissions` is currently only a name placeholder (`0.0.x`) with no code. Until `0.1.0` is on npm, install from GitHub:

```sh
bun add github:trentiums/nitro-ui-permissions
bun run nitro-ui prepare
```

Then add the configuration below and rebuild the native app.

## Configuration

The library never edits your app's configuration. Add only what you request.

**iOS**, in `ios/<App>/Info.plist`:

```xml
<key>NSCameraUsageDescription</key>
<string>Why you need the camera</string>
<key>NSMicrophoneUsageDescription</key>
<string>Why you need the microphone</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>Why you need photos</string>
<key>NSLocationWhenInUseUsageDescription</key>
<string>Why you need location</string>
```

Notifications need no `Info.plist` key.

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
| `checkLocationAccuracy`, `requestLocationAccuracy`, `openPhotoPicker` | rejects | Not implemented yet |

### Statuses

| `RESULTS` | Meaning |
| --- | --- |
| `GRANTED` | Allowed |
| `LIMITED` | Partially allowed (selected photos) |
| `DENIED` | Not granted; you can still call `request` |
| `BLOCKED` | The OS will not prompt again; only Settings can change it (see the Android caveat below) |
| `UNAVAILABLE` | Not supported on this device, OS version or release of this library, or restricted |

## Supported permissions

| Capability | iOS (`PERMISSIONS.IOS`) | Android (`PERMISSIONS.ANDROID`) |
| --- | --- | --- |
| Camera | `CAMERA` | `CAMERA` |
| Microphone | `MICROPHONE` | `RECORD_AUDIO` |
| Photos | `PHOTO_LIBRARY` | `READ_MEDIA_IMAGES`, `READ_MEDIA_VIDEO` (API 33+) |
| Foreground location | `LOCATION_WHEN_IN_USE` | `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION` |
| Notifications | `requestNotifications()` | `requestNotifications()` |

On iOS only these have native handlers. On Android, other `android.*` permission strings go through the same runtime-permission code but are not tested. Progress on the rest is in [COMPATIBILITY.md](COMPATIBILITY.md).

## Android behaviour to know about

- `check()` cannot tell "never asked" from "permanently denied": both are `denied`. Only `request()` reports `blocked`.
- Dismissing a first-time prompt (Back, or tapping outside) also returns `blocked`, although a later `request()` shows the dialog again. The OS reports both cases the same way, and react-native-permissions behaves likewise. Do not treat `blocked` as permanent without letting the user retry.
- Below Android 13 there is no photo permission under these names (`unavailable`) and no notification prompt.

## Migrating from react-native-permissions

1. Import from `nitro-ui-permissions`. Supported calls keep their signatures.
2. Replace object rationales (`{ title, message }`) with a function `() => Promise<boolean>` that shows your own UI.
3. Remove `setup_permissions` Podfile entries and Expo config plugins.
4. Check [Supported permissions](#supported-permissions): contacts, background location, Bluetooth, calendar and others are not ported yet.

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

See [CONTRIBUTING.md](CONTRIBUTING.md). Reports from real devices are especially useful.

## License

[MIT](LICENSE). Portions ported from react-native-permissions (MIT, © 2019 Mathieu Acthernoene); see [UPSTREAM.md](UPSTREAM.md).
