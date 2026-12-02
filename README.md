# nitro-ui-permissions

Universal native permissions management for NitroUI. Lightweight, type-safe, and powered by Nitro. Inspired by [react-native-permissions](https://github.com/zoontek/react-native-permissions).

> **Status: pre-release (0.1.0 in progress).** Checked on an iOS simulator and an Android 14 emulator; not yet on real devices. See [TEST_REPORT.md](TEST_REPORT.md) for exactly what has and has not been tested.

No React Native or Expo runtime. Requests happen only when you call `request*`; importing the package never prompts.

## Install

```sh
bun add nitro-ui-permissions
bun run nitro-ui prepare
```

Requires NitroUI `0.2.x` (Nitro v1), iOS 16+, Android API 26+.

## Usage

```ts
import { check, request, PERMISSIONS, RESULTS } from 'nitro-ui-permissions'

const status = await request(PERMISSIONS.IOS.CAMERA)
if (status === RESULTS.GRANTED) {
  // Camera access granted
}
```

## API

| Function | Notes |
| --- | --- |
| `check(permission)` | Never prompts. |
| `request(permission, rationale?)` | Prompts only if the OS can still show a dialog. |
| `checkMultiple(permissions)` / `requestMultiple(permissions)` | Duplicates removed; requests are serialized. |
| `checkNotifications()` / `requestNotifications(options?, rationale?)` | `{ status, settings }`. |
| `openSettings(type?)` | `'application'` (default), `'notifications'`, plus Android `'alarms'`, `'fullscreen'`. |
| `checkLocationAccuracy`, `requestLocationAccuracy`, `openPhotoPicker` | **Reject** with "not supported in this release". |
| `PERMISSIONS`, `RESULTS` | Same shape as upstream. |

Statuses: `unavailable`, `denied`, `blocked`, `granted`, `limited`.

### Supported in 0.1.0

| Capability | iOS | Android |
| --- | --- | --- |
| Camera | `PERMISSIONS.IOS.CAMERA` | `PERMISSIONS.ANDROID.CAMERA` |
| Microphone | `PERMISSIONS.IOS.MICROPHONE` | `PERMISSIONS.ANDROID.RECORD_AUDIO` |
| Photos | `PERMISSIONS.IOS.PHOTO_LIBRARY` (`limited` supported) | `READ_MEDIA_IMAGES` / `READ_MEDIA_VIDEO` (API 33+; `limited` on API 34+) |
| Foreground location | `PERMISSIONS.IOS.LOCATION_WHEN_IN_USE` | `ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION` |
| Notifications | `requestNotifications()` | `requestNotifications()` (API 33+ prompts; older reads the app switch) |

Every other upstream permission is tracked in [COMPATIBILITY.md](COMPATIBILITY.md). On Android any manifest permission string works with `check`/`request`; on iOS only the four above have handlers, others resolve `unavailable`.

## Configuration (you must add these)

The library never edits your app's configuration.

**iOS `Info.plist`** (only for what you request):
`NSCameraUsageDescription`, `NSMicrophoneUsageDescription`, `NSPhotoLibraryUsageDescription`, `NSLocationWhenInUseUsageDescription`.
If a key is missing, `request` **rejects** with `E_MISSING_USAGE_DESCRIPTION` instead of letting iOS terminate the app.

**Android `AndroidManifest.xml`**: declare each permission you request, e.g. `CAMERA`, `RECORD_AUDIO`, `ACCESS_FINE_LOCATION`, `READ_MEDIA_IMAGES`, `POST_NOTIFICATIONS`. An undeclared permission is denied by the OS without a prompt.

## Differences from react-native-permissions

- `rationale` is a function `() => Promise<boolean>`; the `{ title, message, ... }` object form needs `Alert`, which NitroUI lacks.
- No `Platform`-split entry points: one import for both platforms.
- Android `check()` cannot tell "never asked" from "denied permanently". Both are `denied`. `request()` returns `blocked` when the OS will no longer show the dialog (same heuristic as upstream).
- Android: dismissing a first-time prompt (Back or tap outside) also returns `blocked`, even though a later `request()` shows the dialog again. The OS reports both cases identically. Do not treat `blocked` as permanent without allowing the user to retry.
- iOS notification requests call `registerForRemoteNotifications()` when granted (as upstream).
- Not yet: Windows (out of scope), contacts, background location, bluetooth, calendar, motion, speech, storage, phone/SMS, exact alarms, location accuracy, photo picker.

## Migrating from react-native-permissions

Change the import to `nitro-ui-permissions`; call sites for the supported functions are unchanged. Replace object-form rationales with a function that shows your own UI. Remove any Expo config plugin / `react-native-permissions` Podfile `setup_permissions` entries: handlers are always compiled for the four iOS permissions above.

## Example app

`example/` is a standalone NitroUI app that checks and requests every implemented permission.

```sh
cd example && bun install && bun run ios   # or: bun run android
```

## License

MIT. Portions derived from react-native-permissions (MIT, © 2019 Mathieu Acthernoene); see [UPSTREAM.md](UPSTREAM.md).
