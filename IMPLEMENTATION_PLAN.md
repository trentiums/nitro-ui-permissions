# Implementation plan

## Findings (2026-12-02)
- NitroUI 0.2.1 is a standalone Hermes host built on **Nitro v1** (`nitro-core@1.0.0-alpha.nightly.137...`), not react-native-nitro-modules. Modules are SwiftPM (iOS) + Gradle/CMake (Android) and ship their `nitrogen/generated` output (see `nitro-mmkv@0.2.1`).
- Android: `NitroActivity` extends `AppCompatActivity`. A module registers a `NitroActivityInitializer` via `nitroUI.android.activityInitializer` in package.json; `onCreate(activity)` runs for every Activity before STARTED, which is the correct moment for `registerForActivityResult`.
- iOS: upstream handlers are Obj-C; NitroUI modules are SwiftPM, so handlers are ported to Swift.
- Competitors: no Nitro/NitroUI permissions library found on GitHub or npm search (2026-12-02).
- Toolchain: Xcode 27.2, Bun 1.2.5, JDK 21, NDK 27.1/28.2, CMake 3.22.1, Android platform 36. NitroUI docs ask for NDK 29.0.14206865 and JDK 17: **to be verified** in the build.

## Milestones
1. [x] Research, name reservation, repo
2. [ ] Scaffold package + nitrogen bindings
3. [ ] Camera PoC on iOS and Android
4. [ ] Microphone, photos, foreground location, notifications
5. [ ] Example app
6. [ ] Tests, docs, CI, packed-artifact install test
