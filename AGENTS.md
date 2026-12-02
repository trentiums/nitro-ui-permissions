# Architecture and guidelines

- Nitro v1 (`nitro-core` alpha, pinned) HybridObject `PermissionsNative` in `src/Permissions.nitro.ts`; public API is a thin TS layer in `src/index.ts`.
- iOS: Swift handlers in `ios/Handlers`, requests serialized by `RequestQueue` (actor). Missing Info.plist usage keys reject rather than crash.
- Android: `PermissionsActivityInitializer` registers an ActivityResult launcher (fixed key, survives recreation); `PermissionsHost` serializes requests on the main thread.
- Native module name must not start with `NitroUI` (reserved by the NitroUI CLI).
- iOS handlers are wrapped in `#if PERMISSION_<Name>`; keep names in sync in `bin/setup.js`. Never commit a `configuredPermissions` value other than `nil`.
- Never request on import. Never return `granted` without a native check. Do not list unimplemented features as supported.
- Document every ported file in `UPSTREAM.md`.
- `skills/nitro-ui-permissions/SKILL.md` is for consumers of the library; update it with any public API or configuration change.
