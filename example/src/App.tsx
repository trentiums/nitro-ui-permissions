import { useMemo, useState } from 'react'
import { Platform } from 'nitro-ui-core'
import { ScrollView, ScrollViewContent, TapGestureRecognizer, Text, useColorScheme, View } from 'nitro-ui-renderer'
import {
  check,
  checkMultiple,
  checkNotifications,
  openSettings,
  PERMISSIONS,
  request,
  requestMultiple,
  requestNotifications,
  type Permission,
} from 'nitro-ui-permissions'

type Row = { label: string; permission: Permission }

const rows: Row[] =
  Platform.OS === 'ios'
    ? [
        { label: 'Camera', permission: PERMISSIONS.IOS.CAMERA },
        { label: 'Microphone', permission: PERMISSIONS.IOS.MICROPHONE },
        { label: 'Photo library', permission: PERMISSIONS.IOS.PHOTO_LIBRARY },
        { label: 'Location (when in use)', permission: PERMISSIONS.IOS.LOCATION_WHEN_IN_USE },
      ]
    : [
        { label: 'Camera', permission: PERMISSIONS.ANDROID.CAMERA },
        { label: 'Microphone', permission: PERMISSIONS.ANDROID.RECORD_AUDIO },
        { label: 'Photos (images)', permission: PERMISSIONS.ANDROID.READ_MEDIA_IMAGES },
        { label: 'Location (fine)', permission: PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION },
      ]

const statusColor: Record<string, number> = {
  granted: 0x2e9e4fff,
  limited: 0xc98a00ff,
  denied: 0xc2410cff,
  blocked: 0xb91c1cff,
  unavailable: 0x6b7280ff,
}

function Button({ title, onPress }: { title: string; onPress: () => void }) {
  const dark = useColorScheme() === 'dark'
  const gestures = useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = onPress
    return [tap]
  }, [onPress])
  return (
    <View
      gestureRecognizers={gestures}
      style={{ background: dark ? 0x3a3a3cff : 0xe5e5eaff, cornerRadius: 10 }}
      layout={{ paddingVertical: 8, paddingHorizontal: 14, marginRight: 8 }}
    >
      <Text color={dark ? 'white' : 'black'}>{title}</Text>
    </View>
  )
}

export function App() {
  const dark = useColorScheme() === 'dark'
  const text = dark ? 'white' : 'black'
  const [statuses, setStatuses] = useState<Record<string, string>>({})
  const [log, setLog] = useState<string[]>([])

  const note = (line: string) => setLog((previous) => [line, ...previous].slice(0, 12))
  const run = (label: string, action: () => Promise<unknown>) => () => {
    action().then(
      (result) => note(`${label} → ${JSON.stringify(result)}`),
      (error) => note(`${label} ✗ ${String(error?.message ?? error)}`),
    )
  }
  const set = (key: string, status: string) => setStatuses((previous) => ({ ...previous, [key]: status }))

  return (
    <ScrollView layout={{ flex: 1 }}>
      <ScrollViewContent layout={{ padding: 20, paddingTop: 64 }}>
        <Text fontSize={26} color={text}>nitro-ui-permissions</Text>
        <Text color={0x888888ff} layout={{ marginBottom: 16 }}>Platform: {Platform.OS}</Text>

        {rows.map(({ label, permission }) => (
          <View key={permission} layout={{ marginBottom: 16 }}>
            <Text color={text}>{label}</Text>
            <Text color={statusColor[statuses[permission] ?? 'unavailable']}>
              {statuses[permission] ?? 'not checked'}
            </Text>
            <View layout={{ flexDirection: 'row', marginTop: 6 }}>
              <Button
                title="Check"
                onPress={run(`check ${label}`, async () => {
                  const status = await check(permission)
                  set(permission, status)
                  return status
                })}
              />
              <Button
                title="Request"
                onPress={run(`request ${label}`, async () => {
                  const status = await request(permission)
                  set(permission, status)
                  return status
                })}
              />
            </View>
          </View>
        ))}

        <Text color={text}>Notifications</Text>
        <View layout={{ flexDirection: 'row', marginVertical: 6 }}>
          <Button title="Check" onPress={run('checkNotifications', checkNotifications)} />
          <Button title="Request" onPress={run('requestNotifications', () => requestNotifications(['alert', 'badge', 'sound']))} />
        </View>

        <Text color={text} layout={{ marginTop: 10 }}>All at once</Text>
        <View layout={{ flexDirection: 'row', marginVertical: 6 }}>
          <Button title="Check all" onPress={run('checkMultiple', () => checkMultiple(rows.map((r) => r.permission)))} />
          <Button title="Request all" onPress={run('requestMultiple', () => requestMultiple(rows.map((r) => r.permission)))} />
          <Button title="Settings" onPress={run('openSettings', () => openSettings())} />
        </View>

        <Text color={text} layout={{ marginTop: 18 }}>Log</Text>
        {log.map((line, index) => (
          <Text key={index} fontSize={12} color={0x888888ff}>{line}</Text>
        ))}
      </ScrollViewContent>
    </ScrollView>
  )
}
