import { useEffect, useMemo, useState } from 'react'
import { Platform } from 'nitro-ui-core'
import {
  Image, ScrollView, ScrollViewContent, TapGestureRecognizer, Text, useColorScheme, useSafeAreaInsets, View,
} from 'nitro-ui-renderer'
import {
  canScheduleExactAlarms, canUseFullScreenIntent, check, checkLocationAccuracy, checkNotifications, openContactPicker,
  openPhotoPicker, openSettings, requestLocationAccuracy, PERMISSIONS, request, requestMultiple, requestNotifications, RESULTS,
  type Permission, type PermissionStatus,
} from 'nitro-ui-permissions'
import person from './assets/icons/person.svg'
import calendar from './assets/icons/calendar.svg'
import shield from './assets/icons/shield.svg'
import bell from './assets/icons/bell.svg'
import camera from './assets/icons/camera.svg'
import checkmark from './assets/icons/check.svg'
import location from './assets/icons/location.svg'
import microphone from './assets/icons/microphone.svg'
import photos from './assets/icons/photos.svg'

const ios = Platform.OS === 'ios'

type Item = { key: string; title: string; why: string; icon: typeof camera; permission?: Permission; constant: string; run?: () => Promise<unknown> }

const items: Item[] = [
  {
    key: 'camera', title: 'Camera', why: 'Scan and take photos', icon: camera,
    permission: ios ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA,
    constant: ios ? 'PERMISSIONS.IOS.CAMERA' : 'PERMISSIONS.ANDROID.CAMERA',
  },
  {
    key: 'microphone', title: 'Microphone', why: 'Record voice notes', icon: microphone,
    permission: ios ? PERMISSIONS.IOS.MICROPHONE : PERMISSIONS.ANDROID.RECORD_AUDIO,
    constant: ios ? 'PERMISSIONS.IOS.MICROPHONE' : 'PERMISSIONS.ANDROID.RECORD_AUDIO',
  },
  {
    key: 'photos', title: 'Photos', why: 'Attach from your library', icon: photos,
    permission: ios ? PERMISSIONS.IOS.PHOTO_LIBRARY : PERMISSIONS.ANDROID.READ_MEDIA_IMAGES,
    constant: ios ? 'PERMISSIONS.IOS.PHOTO_LIBRARY' : 'PERMISSIONS.ANDROID.READ_MEDIA_IMAGES',
  },
  {
    key: 'location', title: 'Location', why: 'Show what is nearby', icon: location,
    permission: ios ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
    constant: ios ? 'PERMISSIONS.IOS.LOCATION_WHEN_IN_USE' : 'PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION',
  },
  { key: 'notifications', title: 'Notifications', why: 'Alerts and reminders', icon: bell, constant: '' },
]

// Everything beyond the five core permissions. iOS rows need `bun run permissions:all` (see README).
function more(names: string[], icon: typeof camera): Item[] {
  const table = (ios ? PERMISSIONS.IOS : PERMISSIONS.ANDROID) as Record<string, Permission>
  return names.map((name) => {
    const words = name.toLowerCase().replace(/_/g, ' ')
    return {
      key: name, title: (words[0]!.toUpperCase() + words.slice(1)).replace('Face id', 'Face ID').replace('Storekit', 'StoreKit'), why: 'Not requested yet', icon,
      permission: table[name]!, constant: `PERMISSIONS.${ios ? 'IOS' : 'ANDROID'}.${name}`,
    }
  })
}

const extras: Item[] = ios
  ? [
      ...more(['CONTACTS'], person),
      ...more(['CALENDARS_WRITE_ONLY', 'CALENDARS', 'REMINDERS'], calendar),
      ...more(['LOCATION_ALWAYS'], location),
      ...more(['PHOTO_LIBRARY_ADD_ONLY'], photos),
      ...more(['MEDIA_LIBRARY', 'SPEECH_RECOGNITION', 'MOTION', 'APP_TRACKING_TRANSPARENCY', 'FACE_ID', 'BLUETOOTH', 'STOREKIT'], shield),
    ]
  : [
      ...more(['READ_CONTACTS'], person),
      ...more(['READ_CALENDAR'], calendar),
      ...more(['ACCESS_BACKGROUND_LOCATION'], location),
      ...more(['BLUETOOTH_CONNECT', 'ACTIVITY_RECOGNITION', 'READ_PHONE_STATE', 'SEND_SMS', 'BODY_SENSORS', 'NEARBY_WIFI_DEVICES'], shield),
    ]

const action = (title: string, code: string, icon: typeof camera, run: () => Promise<unknown>): Item =>
  ({ key: code, title, why: 'Function', icon, constant: code, run })

const actions: Item[] = ios
  ? [
      action('Location accuracy', 'checkLocationAccuracy()', location, checkLocationAccuracy),
      action('Full accuracy', "requestLocationAccuracy({ purposeKey: 'demo' })", location, () => requestLocationAccuracy({ purposeKey: 'demo' })),
      action('Photo picker', 'openPhotoPicker()', photos, openPhotoPicker),
      action('Contact picker', 'openContactPicker()', person, openContactPicker),
    ]
  : [
      action('Exact alarms', 'canScheduleExactAlarms()', calendar, canScheduleExactAlarms),
      action('Full-screen intent', 'canUseFullScreenIntent()', shield, canUseFullScreenIntent),
    ]

function palette(dark: boolean) {
  const accent = ios ? (dark ? 0x0a84ffff : 0x0066ccff) : dark ? 0xa8c7faff : 0x0b57d0ff
  return {
    background: dark ? (ios ? 0x000000ff : 0x111318ff) : ios ? 0xf2f2f7ff : 0xf8f9ffff,
    surface: dark ? (ios ? 0x1c1c1eff : 0x1d2024ff) : ios ? 0xffffffff : 0xeef0f8ff,
    separator: dark ? 0x38383aff : ios ? 0xe3e3e8ff : 0xdcdfe8ff,
    label: dark ? 0xffffffff : 0x14161aff,
    secondary: dark ? 0xaeaeb6ff : 0x5c5e66ff,
    accent,
    onAccent: dark && !ios ? 0x062e6fff : 0xffffffff,
    tint: dark ? 0x2b3a55ff : ios ? 0xe5effaff : 0xd3e3fdff,
    status: {
      granted: dark ? 0x5fd37fff : 0x146c2eff,
      limited: dark ? 0xf2c04cff : 0x8a5a00ff,
      denied: dark ? 0xaeaeb6ff : 0x5c5e66ff,
      blocked: dark ? 0xff8a80ff : 0xb3261eff,
      unavailable: dark ? 0xaeaeb6ff : 0x5c5e66ff,
    } satisfies Record<PermissionStatus, number>,
  }
}

type Colors = ReturnType<typeof palette>

function useTap(onPress: () => void) {
  return useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = onPress
    return [tap]
  }, [onPress])
}

function Button({ title, onPress, colors, kind }: {
  title: string; onPress: () => void; colors: Colors; kind: 'filled' | 'tonal' | 'plain'
}) {
  const gestures = useTap(onPress)
  const filled = kind === 'filled'
  const height = ios ? 44 : 48
  return (
    <View
      gestureRecognizers={gestures}
      style={{
        background: filled ? colors.accent : kind === 'tonal' ? colors.tint : 0x00000000,
        cornerRadius: filled && ios ? 14 : height / 2,
      }}
      layout={{ height, minWidth: 84, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text fontSize={15} fontWeight="semibold" color={filled ? colors.onAccent : colors.accent}>{title}</Text>
    </View>
  )
}

function Row({ item, status, last, colors, onRequest, onSettings }: {
  item: Item; status?: PermissionStatus; last: boolean; colors: Colors; onRequest: () => void; onSettings: () => void
}) {
  // Tapping the row body also requests: on Android a dismissed prompt reports `blocked` but can be shown again.
  const gestures = useTap(onRequest)
  const allowed = status === RESULTS.GRANTED
  return (
    <View layout={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 12 }}>
      <View gestureRecognizers={gestures} layout={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
        <View
          style={{ background: colors.tint, cornerRadius: ios ? 9 : 20 }}
          layout={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', marginRight: 14 }}
        >
          <Image image={item.icon} style={{ tintColor: colors.accent }} layout={{ width: 22, height: 22 }} />
        </View>
        <View layout={{ flex: 1, gap: 2 }}>
          <Text fontSize={ios ? 17 : 16} fontWeight="medium" color={colors.label}>{item.title}</Text>
          <Text fontSize={13} color={status ? colors.status[status] : colors.secondary}>
            {status && status !== RESULTS.DENIED ? status : item.why}
          </Text>
        </View>
      </View>
      {item.run ? (
        <Button title="Run" kind="tonal" colors={colors} onPress={onRequest} />
      ) : allowed ? (
        <View layout={{ width: 84, height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Image image={checkmark} style={{ tintColor: colors.status.granted }} layout={{ width: 26, height: 26 }} />
        </View>
      ) : status === RESULTS.BLOCKED ? (
        <Button title="Settings" kind="plain" colors={colors} onPress={onSettings} />
      ) : status === RESULTS.LIMITED || status === RESULTS.UNAVAILABLE ? (
        <View layout={{ width: 84 }} />
      ) : (
        <Button title="Allow" kind="tonal" colors={colors} onPress={onRequest} />
      )}
      {last ? null : (
        <View
          style={{ background: colors.separator }}
          layout={{ position: 'absolute', left: 68, right: 0, bottom: 0, height: 0.7 }}
        />
      )}
    </View>
  )
}

export function App() {
  const colors = palette(useColorScheme() === 'dark')
  const insets = useSafeAreaInsets()
  const [statuses, setStatuses] = useState<Record<string, PermissionStatus>>({})
  const [call, setCall] = useState({ code: 'check(permission)', result: 'Checking never shows a prompt.' })

  const set = (key: string, status: PermissionStatus) => setStatuses((previous) => ({ ...previous, [key]: status }))
  const fail = (error: unknown) =>
    setCall((previous) => ({ ...previous, result: String((error as Error)?.message ?? error) }))

  const refresh = () => {
    for (const item of [...items, ...extras]) {
      const status = item.permission ? check(item.permission) : checkNotifications().then((n) => n.status)
      // A request() result such as `blocked` stays visible: check() can only report `denied` for it on Android.
      status.then((next) => setStatuses((previous) =>
        previous[item.key] === RESULTS.BLOCKED && next === RESULTS.DENIED ? previous : { ...previous, [item.key]: next },
      ), fail)
    }
  }

  useEffect(refresh, [])

  const requestOne = (item: Item) => {
    if (item.run) {
      const code = item.constant
      setCall({ code, result: 'Running' })
      item.run().then((value) => setCall({ code, result: `Result: ${JSON.stringify(value) ?? 'done'}` }),
        (error) => setCall({ code, result: String((error as Error)?.message ?? error) }))
      return
    }
    const code = item.permission ? `request(\n  ${item.constant}\n)` : "requestNotifications(['alert', 'sound'])"
    setCall({ code, result: 'Waiting for the system prompt' })
    const status = item.permission
      ? request(item.permission)
      : requestNotifications(['alert', 'sound']).then((n) => n.status)
    status.then((next) => {
      set(item.key, next)
      setCall({ code, result: `Result: '${next}'` })
    }, fail)
  }

  const requestAll = () => {
    const code = 'requestMultiple([...]) + requestNotifications()'
    setCall({ code, result: 'Prompts appear one at a time' })
    requestMultiple(items.flatMap((item) => (item.permission ? [item.permission] : [])))
      .then(async (result) => {
        for (const item of items) if (item.permission) set(item.key, result[item.permission]!)
        set('notifications', (await requestNotifications(['alert', 'sound'])).status)
        const values = Object.values(result)
        setCall({ code, result: `${values.filter((v) => v === RESULTS.GRANTED).length} of ${values.length} permissions granted` })
      })
      .catch(fail)
  }

  const settings = () => {
    setCall({ code: 'openSettings()', result: 'Tap Refresh when you come back' })
    openSettings().catch(fail)
  }

  const allowed = items.filter((item) => {
    const status = statuses[item.key]
    return status === RESULTS.GRANTED || status === RESULTS.LIMITED
  }).length

  const section = (list: Item[]) => (
    <View style={{ background: colors.surface, cornerRadius: ios ? 14 : 24 }} layout={{ overflow: 'hidden' }}>
      {list.map((item, index) => (
        <Row
          key={item.key}
          item={item}
          status={statuses[item.key]}
          last={index === list.length - 1}
          colors={colors}
          onRequest={() => requestOne(item)}
          onSettings={settings}
        />
      ))}
    </View>
  )

  return (
    <View style={{ background: colors.background }} layout={{ flex: 1, paddingTop: insets.top }}>
      <ScrollView layout={{ flex: 1 }} contentInsetAdjustmentBehavior="never">
        <ScrollViewContent
          layout={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 12 }}
        >
          <View layout={{ flexDirection: 'row', alignItems: 'flex-end', marginBottom: 16, paddingLeft: 4 }}>
            <View layout={{ flex: 1, gap: 4 }}>
              <Text fontSize={ios ? 34 : 30} fontWeight={ios ? 'bold' : 'regular'} color={colors.label}>Permissions</Text>
              <Text fontSize={15} color={colors.secondary}>{`${allowed} of ${items.length} allowed`}</Text>
            </View>
            <Button title="Refresh" kind="plain" colors={colors} onPress={refresh} />
          </View>

          {section(items)}

          <View layout={{ marginTop: 16 }}>
            <Button title="Allow all" kind="filled" colors={colors} onPress={requestAll} />
          </View>

          <View layout={{ marginTop: 24, marginBottom: 8, paddingLeft: 4 }}>
            <Text fontSize={15} fontWeight="medium" color={colors.secondary}>More permissions</Text>
          </View>
          {section(extras)}
          <View layout={{ marginTop: 24, marginBottom: 8, paddingLeft: 4 }}>
            <Text fontSize={15} fontWeight="medium" color={colors.secondary}>Functions</Text>
          </View>
          {section(actions)}
        </ScrollViewContent>
      </ScrollView>
      <View
        style={{ background: colors.surface, cornerRadius: ios ? 14 : 20 }}
        layout={{ marginHorizontal: 16, marginTop: 8, marginBottom: insets.bottom + 8, padding: 16, gap: 6 }}
      >
        <Text fontSize={13} fontWeight="medium" color={colors.label}>{call.code}</Text>
        <Text fontSize={13} color={colors.secondary}>{call.result}</Text>
      </View>
    </View>
  )
}
