---
name: nitro-ui-permissions
description: Use when a NitroUI app needs to check or request camera, microphone, photo library, location or notification permissions, open app settings, or migrate from react-native-permissions.
---

# nitro-ui-permissions

Permissions for standalone NitroUI apps (`nitro-ui-core` 0.2.x). Not for React Native or Expo apps; use react-native-permissions there.

## Install

The npm releases `0.0.x` are empty name placeholders. Unless `npm view nitro-ui-permissions version` shows 0.1.0 or later, install from GitHub:

```sh
bun add github:trentiums/nitro-ui-permissions
bun run nitro-ui prepare
```

Rebuild the native app afterwards.

## Native configuration (required, never added automatically)

Add only what the app requests, and tell the user what you added. Write usage strings that state the real reason.

| Need | iOS `Info.plist` | Android `uses-permission` (`android.permission.*`) |
| --- | --- | --- |
| Camera | `NSCameraUsageDescription` | `CAMERA` |
| Microphone | `NSMicrophoneUsageDescription` | `RECORD_AUDIO` |
| Photos | `NSPhotoLibraryUsageDescription` | `READ_MEDIA_IMAGES` / `READ_MEDIA_VIDEO`, plus `READ_MEDIA_VISUAL_USER_SELECTED` |
| Location (foreground) | `NSLocationWhenInUseUsageDescription` | `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION` |
| Notifications | none | `POST_NOTIFICATIONS` |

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

iOS constants: `CAMERA`, `MICROPHONE`, `PHOTO_LIBRARY`, `LOCATION_WHEN_IN_USE`.
Android microphone is `RECORD_AUDIO`; location is `ACCESS_FINE_LOCATION`.
Notifications have no `PERMISSIONS` constant for iOS; use the `*Notifications` functions on both platforms.

## Rules

1. Request in response to a user action, right before the feature needs it. Use `check` on startup; it never prompts.
2. Treat `granted` and `limited` as usable for photos.
3. On Android, `check` returns `denied` even when permanently denied. Keep the last `request` result if you need to show "blocked".
4. Android returns `blocked` when a first prompt is merely dismissed. Offer both a retry (`request`) and a Settings button.
5. There is no app-resume event in this library. Re-run `check` when the user refreshes or the screen is shown again.
6. `rationale` is `() => Promise<boolean>`, not an object. It is only called on Android when the OS recommends explaining.
7. Errors: `E_MISSING_USAGE_DESCRIPTION` (add the Info.plist key), `E_INVALID_ACTIVITY` (no Android Activity attached).

## Not implemented

`checkLocationAccuracy`, `requestLocationAccuracy` and `openPhotoPicker` reject. Contacts, calendars, reminders, Bluetooth, motion, speech, Face ID, tracking, background location, storage, phone/SMS and exact alarms are not ported. Do not write code that assumes they work; tell the user.

## Verify

Build both platforms, then test on a fresh install: `check` is `denied`, `request` shows the dialog, the result matches the choice. Emulator and simulator results do not replace real-device testing.
