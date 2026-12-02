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

// iOS only (reject on Android).
export const checkLocationAccuracy = async (): Promise<LocationAccuracy> =>
  (await native().checkLocationAccuracy()) as LocationAccuracy
export const requestLocationAccuracy = async ({ purposeKey }: LocationAccuracyOptions): Promise<LocationAccuracy> =>
  (await native().requestLocationAccuracy(purposeKey)) as LocationAccuracy
export const openPhotoPicker = async (): Promise<void> => {
  await native().openPhotoPicker()
}
export const openContactPicker = async (): Promise<void> => {
  await native().openContactPicker()
}

// Android only (reject on iOS).
export const canScheduleExactAlarms = async (): Promise<boolean> => native().canScheduleExactAlarms()
export const canUseFullScreenIntent = async (): Promise<boolean> => native().canUseFullScreenIntent()

export default {
  PERMISSIONS, RESULTS,
  check, request, checkMultiple, requestMultiple,
  checkNotifications, requestNotifications, openSettings,
  checkLocationAccuracy, requestLocationAccuracy, openPhotoPicker, openContactPicker,
  canScheduleExactAlarms, canUseFullScreenIntent,
}
