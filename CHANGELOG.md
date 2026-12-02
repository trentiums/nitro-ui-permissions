# Changelog

## 0.2.1 (2026-12-02)
- Documentation site: https://trentiums.github.io/nitro-ui-permissions/ (linked from the README and package homepage).
- README and agent skill record the physical iPhone results. No code changes.

## 0.2.0 (2026-12-02)
- iOS: tracking, Bluetooth, calendars, contacts, Face ID, background location, media library, motion, add-only photos, reminders, Siri, speech recognition, StoreKit.
- Location accuracy, photo and contact pickers, `canScheduleExactAlarms`, `canUseFullScreenIntent`.
- iOS handlers are opt-in through `ios/nitro-ui-permissions.json` and the `nitro-ui-permissions` setup command.
- Android: added missing minimum API levels (`ACCEPT_HANDOVER`, `BODY_SENSORS_BACKGROUND`, `UWB_RANGING`).

## 0.1.0 (2026-12-02)
- Camera, microphone, photos, foreground location, notifications on iOS and Android.
- Android: pending requests survive Activity recreation.
- Agent skill for apps using the library (`skills/`).
- Redesigned example app with per-platform styling and dark mode.
