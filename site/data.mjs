// Permission lists are read from the library source so the site cannot drift from it.
import { readFileSync } from 'node:fs'
import { KNOWN } from '../bin/setup.js'

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const entries = (f) => [...read(f).matchAll(/^\s+([A-Z_]+): '([^']+)',/gm)].map(([, name, id]) => ({ name, id }))

export const KEYS = Object.fromEntries([...read('README.md').matchAll(/^\| `(\w+)` \| .*? \| (NS[^|]+?) \|$/gm)]
  .map(([, name, text]) => [name, text.match(/NS\w+/g)]))
const defaults = ['Camera', 'Microphone', 'PhotoLibrary', 'LocationWhenInUse']
const ios = entries('src/permissions.ios.ts')
const norm = (s) => s.replace(/_/g, '').toLowerCase()

export const IOS = KNOWN.filter((n) => n !== 'Notifications').map((name) => {
  if (!KEYS[name]) throw new Error(`No Info.plist key in README for ${name}`)
  return { name, keys: KEYS[name], isDefault: defaults.includes(name), constant: ios.find((p) => norm(p.name) === norm(name))?.name }
})
export const ANDROID = entries('src/permissions.android.ts')
