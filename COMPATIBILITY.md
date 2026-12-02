# Compatibility with react-native-permissions 5.7.0

| Feature | iOS | Android | Notes |
| --- | --- | --- | --- |
| check / request / checkMultiple / requestMultiple | ✅ build-verified | ✅ (see TEST_REPORT) | |
| checkNotifications / requestNotifications | ✅ | ✅ | Android <13 reads app-level switch |
| openSettings | ✅ | ✅ | |
| Camera, Microphone, Photos, Location (when in use) | ✅ | ✅ | |
| Limited photos | ✅ | ✅ API 34+ | |
| checkLocationAccuracy / requestLocationAccuracy | ❌ rejects | n/a | planned |
| openPhotoPicker / openContactPicker | ❌ rejects | n/a | planned |
| canScheduleExactAlarms / canUseFullScreenIntent | n/a | ❌ | planned |
| Contacts, Calendars, Reminders, Bluetooth, Motion, Speech, Siri, FaceID, MediaLibrary, StoreKit, ATT, Location Always | ❌ | | planned |
| Windows | out of scope | | |
| React Native / Expo | out of scope | | |

Supported OS: iOS 16+, Android API 26+ (NitroUI floor). Android 13+ photo/notification permissions are version-gated; unavailable ones return `unavailable`.
