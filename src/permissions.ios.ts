// iOS permission ids follow react-native-permissions (MIT). See UPSTREAM.md.
// Only permissions with a native handler in this release are listed; the rest of
// upstream's list is tracked in COMPATIBILITY.md. Unknown ids resolve to 'unavailable'.
export const IOS = Object.freeze({
  CAMERA: 'ios.permission.CAMERA',
  LOCATION_WHEN_IN_USE: 'ios.permission.LOCATION_WHEN_IN_USE',
  MICROPHONE: 'ios.permission.MICROPHONE',
  PHOTO_LIBRARY: 'ios.permission.PHOTO_LIBRARY',
} as const)

export type IOSPermissionMap = typeof IOS
