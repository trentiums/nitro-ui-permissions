# Compatibility with react-native-permissions 5.7.0

"Run" = exercised on a simulator, emulator or device (see TEST_REPORT.md). "Built" = compiles, not yet run.

| Feature | iOS | Android |
| --- | --- | --- |
| check / request / checkMultiple / requestMultiple | Run | Run |
| checkNotifications / requestNotifications / openSettings | Run | Run |
| Camera, microphone, photos (incl. limited), foreground location | Run | Run |
| Calendars (full, write-only), contacts, location always, media library, add-only photos, reminders, speech, tracking | Run (opt-in) | n/a |
| Bluetooth, Face ID, motion, StoreKit | Run on a physical iPhone (opt-in) | n/a |
| Siri | Built (opt-in); not run | n/a |
| Background location, contacts, calendar, Bluetooth connect, activity recognition, phone state, send SMS, body sensors, nearby Wi-Fi | n/a | Run (API 37) |
| Other Android constants | n/a | Built, not run |
| Location accuracy, contact picker | Run (opt-in) | rejects |
| Limited photo picker | Built; only the not-limited rejection was run | rejects |
| canScheduleExactAlarms / canUseFullScreenIntent | rejects | Run (API 37) |
| Object-form rationale, Windows, React Native / Expo | not supported | not supported |

Supported OS: iOS 16+, Android API 26+. OS-version-gated permissions return `unavailable` where missing.
