# Test report

Only items marked ✅ were actually run. Date: 2026-12-02.

| Check | Result |
| --- | --- |
| TypeScript typecheck (`tsc --noEmit`, strict) | ✅ pass |
| Unit tests (`bun test`, mocked native, 11 tests) | ✅ 11 pass |
| iOS build, Debug simulator (Xcode 27.2, via `nitro-ui ios --build-only`) | ✅ BUILD SUCCEEDED |
| Android build, Debug arm64-v8a (`nitro-ui android --build-only --abi arm64-v8a`, JDK 21, NDK per Gradle config) | ✅ BUILD SUCCESSFUL, APK produced |
| Example app launches and renders on iOS 26+ simulator (iPhone 17, Release) | ✅ screenshot: docs/example-ios.png |
| iOS flows on simulator (iPhone 17, iOS 26+, Release), driven by tapping the example app | ✅ see below |
| Android device permission flows | ⏳ not run (needs a real device) |
| Packed-tarball install into fresh NitroUI app | ⏳ not run |
| No React Native / Expo in runtime dependencies | ⏳ not yet verified on the packed artifact |

Not covered by automation: real OS prompts, revocation in Settings, Android 14 partial photo grant, concurrency of native requests. See the device checklist in CONTRIBUTING.md.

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

**Not yet exercised on iOS:** Location/Photos/Notifications "Don't Allow" paths, revocation in Settings while running, `openSettings`, missing `Info.plist` key (`E_MISSING_USAGE_DESCRIPTION`), real hardware, iOS 16 to 25 behaviour.
