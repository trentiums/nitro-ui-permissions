# Contributing

Requires Bun >= 1.4 (NitroUI uses `Bun.JSONC`), Xcode 27, Android SDK 36 + NDK, JDK 17+.

```sh
bun install
bun run specs      # regenerate Nitro bindings after editing src/Permissions.nitro.ts
bun run typecheck
bun test
cd example && bun run ios        # or android
```

Commit `nitrogen/generated` (published packages ship it). Keep upstream attribution in `UPSTREAM.md` current when porting code.

## Manual test checklist
For each permission: fresh install → `check` (denied) → `request` → Allow (granted) → revoke in Settings → `check` (denied) → request + Deny twice (Android: blocked) → `openSettings`. Also: Android 14 "Select photos" → `limited`; call `requestMultiple` twice concurrently and confirm one dialog at a time; rotate the device during a prompt.

## Documentation site

Sources are in `site/`; `bun site/build.mjs` writes the pages to `docs/`, which GitHub Pages serves from `main`. Commit both.
