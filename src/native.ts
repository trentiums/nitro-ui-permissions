import { PermissionsNative } from './Permissions.nitro'

let instance: PermissionsNative | undefined

/** Lazily constructed: importing the package never touches native code or requests anything. */
export const native = (): PermissionsNative => (instance ??= new PermissionsNative())
