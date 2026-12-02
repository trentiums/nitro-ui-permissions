# Upstream attribution

`nitro-ui-permissions` is a port of ideas, API shape and platform logic from
[`react-native-permissions`](https://github.com/zoontek/react-native-permissions)
(MIT, Copyright (c) 2019 Mathieu Acthernoene).

- Upstream version studied: **5.7.0**
- Upstream commit: **2dad426eb2810b78a92e057c5213fa0319408c5e** (2026-11-23)
- NitroUI studied: `margelo/nitro-ui` @ `1ff4958c465bd6f33d941ce4bd6367f1fd9ff407` (npm 0.2.1)
- Nitro studied: `margelo/nitro` @ `215c15303ead0b070e73a7936d9d4d6031878535`

The upstream MIT notice is reproduced in `LICENSE` alongside this project's own.

## Reused / ported files

| Upstream file | Ours | Nature |
| --- | --- | --- |
| `src/results.ts`, `src/types.ts`, `src/contract.ts` | `src/` | Copied, adapted |
| `src/permissions.android.ts`, `src/permissions.ios.ts` | `src/permissions*.ts` | Copied (v0.1.0 subset) |
| `android/.../RNPermissionsModuleImpl.kt` | `android/.../PermissionsImpl.kt` | Ported (React bridge removed) |
| `ios/Camera`, `Microphone`, `PhotoLibrary`, `LocationWhenInUse`, `Notifications` handlers | `ios/Handlers/*.swift` | Ported Obj-C to Swift |
