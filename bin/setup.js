#!/usr/bin/env node
// Writes the app's iOS permission list into this package's Package.swift. Run from the app folder.
import { existsSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const KNOWN = [
  'AppTrackingTransparency',
  'Bluetooth',
  'Calendars',
  'CalendarsWriteOnly',
  'Camera',
  'Contacts',
  'FaceID',
  'LocationAccuracy',
  'LocationAlways',
  'LocationWhenInUse',
  'MediaLibrary',
  'Microphone',
  'Motion',
  'Notifications',
  'PhotoLibrary',
  'PhotoLibraryAddOnly',
  'Reminders',
  'Siri',
  'SpeechRecognition',
  'StoreKit',
]
const LINE = /^let configuredPermissions: \[String\]\? = .*$/m

export function apply(manifest, permissions) {
  if (permissions != null) {
    if (!Array.isArray(permissions)) throw new Error('"permissions" must be an array')
    const unknown = permissions.filter((name) => !KNOWN.includes(name))
    if (unknown.length) throw new Error(`Unknown permissions: ${unknown.join(', ')}. Valid: ${KNOWN.join(', ')}`)
  }
  if (!LINE.test(manifest)) throw new Error('configuredPermissions line not found in Package.swift')
  const value = permissions == null ? 'nil' : JSON.stringify(permissions)
  return manifest.replace(LINE, `let configuredPermissions: [String]? = ${value}`)
}

if (process.argv[1] && isEntry()) {
  const config = join(process.cwd(), 'ios', 'nitro-ui-permissions.json')
  const permissions = existsSync(config) ? JSON.parse(readFileSync(config, 'utf8')).permissions : null
  const manifest = fileURLToPath(new URL('../Package.swift', import.meta.url))
  const next = apply(readFileSync(manifest, 'utf8'), permissions)
  rmSync(manifest) // never write through a link into the package manager's cache
  writeFileSync(manifest, next)
  console.log(`nitro-ui-permissions: iOS permissions = ${permissions ? permissions.join(', ') || '(none)' : 'defaults'}`)
  console.log('Now run `nitro-ui prepare` and rebuild.')
}

function isEntry() {
  return realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
}
