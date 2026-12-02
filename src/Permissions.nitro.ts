import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/PermissionsNative'

/** Result of a notification check or request. `status` is a `PermissionStatus` string. */
export interface NativeNotificationsResult {
  status: string
  settings: Record<string, boolean>
}

/**
 * Raw native bridge. Not public API: use the functions exported from `nitro-ui-permissions`.
 * Statuses are the strings `unavailable | denied | blocked | granted | limited`.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridPermissionsNative' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridPermissionsNative' } })
export declare class PermissionsNative extends HybridObject {
  public constructor()
  check(permission: string): Promise<string>
  request(permission: string): Promise<string>
  checkMultiple(permissions: string[]): Promise<Record<string, string>>
  requestMultiple(permissions: string[]): Promise<Record<string, string>>
  checkNotifications(): Promise<NativeNotificationsResult>
  requestNotifications(options: string[]): Promise<NativeNotificationsResult>
  openSettings(type: string): Promise<void>
  checkLocationAccuracy(): Promise<string>
  requestLocationAccuracy(purposeKey: string): Promise<string>
  openPhotoPicker(): Promise<void>
  openContactPicker(): Promise<void>
  canScheduleExactAlarms(): Promise<boolean>
  canUseFullScreenIntent(): Promise<boolean>
  shouldShowRequestRationale(permission: string): Promise<boolean>
}
