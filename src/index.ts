import { native } from './native'
import { PERMISSIONS } from './permissions'
import { RESULTS } from './results'
import type {
  LocationAccuracy,
  LocationAccuracyOptions,
  NotificationOption,
  NotificationsResponse,
  Permission,
  PermissionStatus,
  Rationale,
  SettingsType,
} from './types'

export { PERMISSIONS } from './permissions'
export { RESULTS } from './results'
export * from './types'

const uniq = <T>(items: T[]): T[] => items.filter((item, i) => item != null && items.indexOf(item) === i)

const notSupported = (name: string): Promise<never> =>
  Promise.reject(new Error(`[nitro-ui-permissions] ${name} is not supported in this release. See COMPATIBILITY.md.`))

export const check = async (permission: Permission): Promise<PermissionStatus> =>
  (await native().check(permission)) as PermissionStatus

export const request = async (permission: Permission, rationale?: Rationale): Promise<PermissionStatus> => {
  if (rationale != null && (await native().shouldShowRequestRationale(permission))) {
    if (!(await rationale())) return check(permission)
  }
  return (await native().request(permission)) as PermissionStatus
}

export const checkMultiple = async <P extends Permission[]>(
  permissions: P,
): Promise<Record<P[number], PermissionStatus>> =>
  (await native().checkMultiple(uniq(permissions))) as Record<P[number], PermissionStatus>

export const requestMultiple = async <P extends Permission[]>(
  permissions: P,
): Promise<Record<P[number], PermissionStatus>> =>
  (await native().requestMultiple(uniq(permissions))) as Record<P[number], PermissionStatus>

export const checkNotifications = async (): Promise<NotificationsResponse> =>
  (await native().checkNotifications()) as NotificationsResponse

export const requestNotifications = async (
  options: NotificationOption[] = [],
  rationale?: Rationale,
): Promise<NotificationsResponse> => {
  if (rationale != null && (await native().shouldShowRequestRationale('android.permission.POST_NOTIFICATIONS'))) {
    if (!(await rationale())) return checkNotifications()
  }
  return (await native().requestNotifications(options)) as NotificationsResponse
}

export const openSettings = async (type: SettingsType = 'application'): Promise<void> => {
  await native().openSettings(type)
}

// Tracked for a later release (see COMPATIBILITY.md). They reject instead of pretending to work.
export const checkLocationAccuracy = (): Promise<LocationAccuracy> => notSupported('checkLocationAccuracy')
export const requestLocationAccuracy = (_options: LocationAccuracyOptions): Promise<LocationAccuracy> =>
  notSupported('requestLocationAccuracy')
export const openPhotoPicker = (): Promise<void> => notSupported('openPhotoPicker')

export default {
  PERMISSIONS, RESULTS,
  check, request, checkMultiple, requestMultiple,
  checkNotifications, requestNotifications, openSettings,
  checkLocationAccuracy, requestLocationAccuracy, openPhotoPicker,
}
