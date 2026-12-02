// Adapted from react-native-permissions (MIT). See UPSTREAM.md.
import type { AndroidPermissionMap } from './permissions.android'
import type { IOSPermissionMap } from './permissions.ios'
import type { ResultMap } from './results'

type ValueOf<T> = T[keyof T]

export type AndroidPermission = ValueOf<AndroidPermissionMap>
export type IOSPermission = ValueOf<IOSPermissionMap>
export type Permission = AndroidPermission | IOSPermission
export type PermissionStatus = ValueOf<ResultMap>

/**
 * Called on Android before showing the system prompt when the OS recommends explaining first.
 * Resolve `true` to continue with the request, `false` to only check.
 * Difference from upstream: the `{ title, message, ... }` object form is not supported, because
 * NitroUI has no built-in Alert. Render your own UI inside the function.
 */
export type Rationale = () => Promise<boolean>

export type LocationAccuracy = 'full' | 'reduced'
export type LocationAccuracyOptions = { purposeKey: string }

export type NotificationOption =
  | 'alert' | 'badge' | 'sound' | 'carPlay' | 'criticalAlert' | 'provisional' | 'providesAppSettings'

export type NotificationSettings = {
  alert?: boolean
  badge?: boolean
  sound?: boolean
  carPlay?: boolean
  criticalAlert?: boolean
  provisional?: boolean
  providesAppSettings?: boolean
  lockScreen?: boolean
  notificationCenter?: boolean
}

export type NotificationsResponse = {
  status: PermissionStatus
  settings: NotificationSettings
}

export type SettingsType = 'application' | 'alarms' | 'fullscreen' | 'notifications'
