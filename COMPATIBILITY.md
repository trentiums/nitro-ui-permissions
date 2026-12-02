# Compatibility with react-native-permissions 5.7.0

"Run" = exercised on a simulator or emulator (see TEST_REPORT.md). "Built" = compiles, not yet run.

| Feature | iOS | Android |
| --- | --- | --- |
| check / request / checkMultiple / requestMultiple | Run | Run |
| checkNotifications / requestNotifications / openSettings | Run | Run |
| Camera, microphone, photos (incl. limited), foreground location | Run | Run |
| Tracking, Bluetooth, calendars (full, write-only), contacts, Face ID, background location, media library, motion, add-only photos, reminders, Siri, speech, StoreKit | Built (opt-in) | n/a or generic path, not run |
| Other Android constants (background location, contacts, calendar, Bluetooth, phone, SMS, sensors...) | n/a | Built, not run |
| Location accuracy, photo picker, contact picker | Built (opt-in) | rejects |
| canScheduleExactAlarms / canUseFullScreenIntent | rejects | Built |
| Object-form rationale, Windows, React Native / Expo | not supported | not supported |

Supported OS: iOS 16+, Android API 26+. OS-version-gated permissions return `unavailable` where missing.
