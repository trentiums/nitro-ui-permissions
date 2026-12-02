import { beforeEach, describe, expect, mock, test } from 'bun:test'

type Call = [string, ...unknown[]]
const calls: Call[] = []
let rationaleNeeded = false

const fake = {
  check: async (p: string) => (calls.push(['check', p]), 'denied'),
  request: async (p: string) => (calls.push(['request', p]), 'granted'),
  checkMultiple: async (ps: string[]) => (calls.push(['checkMultiple', ps]), Object.fromEntries(ps.map((p) => [p, 'denied']))),
  requestMultiple: async (ps: string[]) => (calls.push(['requestMultiple', ps]), Object.fromEntries(ps.map((p) => [p, 'granted']))),
  checkNotifications: async () => ({ status: 'denied', settings: {} }),
  requestNotifications: async (o: string[]) => (calls.push(['requestNotifications', o]), { status: 'granted', settings: {} }),
  openSettings: async (t: string) => void calls.push(['openSettings', t]),
  shouldShowRequestRationale: async () => rationaleNeeded,
}

mock.module('../src/Permissions.nitro', () => ({ PermissionsNative: class { constructor() { return fake } } }))

const api = await import('../src/index')

beforeEach(() => { calls.length = 0; rationaleNeeded = false })

describe('constants', () => {
  test('RESULTS matches upstream', () => {
    expect(api.RESULTS).toEqual({ UNAVAILABLE: 'unavailable', BLOCKED: 'blocked', DENIED: 'denied', GRANTED: 'granted', LIMITED: 'limited' })
  })
  test('PERMISSIONS ids', () => {
    expect(api.PERMISSIONS.IOS.CAMERA).toBe('ios.permission.CAMERA')
    expect(api.PERMISSIONS.ANDROID.CAMERA).toBe('android.permission.CAMERA')
    expect(api.PERMISSIONS.ANDROID.RECORD_AUDIO).toBe('android.permission.RECORD_AUDIO')
  })
})

describe('methods', () => {
  test('check/request pass through', async () => {
    expect(await api.check(api.PERMISSIONS.IOS.CAMERA)).toBe('denied')
    expect(await api.request(api.PERMISSIONS.IOS.CAMERA)).toBe('granted')
  })
  test('multiple de-duplicates', async () => {
    const c = api.PERMISSIONS.ANDROID.CAMERA
    await api.requestMultiple([c, c, api.PERMISSIONS.ANDROID.RECORD_AUDIO])
    expect(calls[0]).toEqual(['requestMultiple', [c, api.PERMISSIONS.ANDROID.RECORD_AUDIO]])
  })
  test('rationale declined falls back to check, never prompts', async () => {
    rationaleNeeded = true
    expect(await api.request(api.PERMISSIONS.ANDROID.CAMERA, async () => false)).toBe('denied')
    expect(calls.some(([n]) => n === 'request')).toBe(false)
  })
  test('rationale accepted prompts', async () => {
    rationaleNeeded = true
    expect(await api.request(api.PERMISSIONS.ANDROID.CAMERA, async () => true)).toBe('granted')
  })
  test('rationale skipped when OS does not recommend it', async () => {
    let shown = false
    await api.request(api.PERMISSIONS.ANDROID.CAMERA, async () => ((shown = true), true))
    expect(shown).toBe(false)
  })
  test('openSettings defaults to application', async () => {
    await api.openSettings()
    expect(calls[0]).toEqual(['openSettings', 'application'])
  })
  test('notifications default options are forwarded as given', async () => {
    await api.requestNotifications()
    expect(calls[0]).toEqual(['requestNotifications', []])
  })
  test('unsupported methods reject honestly', async () => {
    await expect(api.openPhotoPicker()).rejects.toThrow('not supported')
    await expect(api.checkLocationAccuracy()).rejects.toThrow('not supported')
  })
  test('importing never calls native', () => {
    expect(calls.length).toBe(0)
  })
})
