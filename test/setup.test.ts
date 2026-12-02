import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
// @ts-expect-error plain JS script
import { apply, KNOWN } from '../bin/setup.js'

const manifest = readFileSync(new URL('../Package.swift', import.meta.url), 'utf8')

test('writes the list into Package.swift and can reset it', () => {
  const next = apply(manifest, ['Camera', 'Contacts'])
  expect(next).toContain('let configuredPermissions: [String]? = ["Camera","Contacts"]')
  expect(apply(next, null)).toBe(manifest)
})

test('rejects unknown names', () => {
  expect(() => apply(manifest, ['Camra'])).toThrow('Unknown permissions: Camra')
})

test('every name has a matching Swift compile flag', () => {
  const swift = [...new Bun.Glob('ios/**/*.swift').scanSync('.')].map((f) => readFileSync(f, 'utf8')).join('')
  for (const name of KNOWN) if (name !== 'Notifications') expect(swift).toContain(`#if PERMISSION_${name}\n`)
})
