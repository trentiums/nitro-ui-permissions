import { ANDROID } from './permissions.android'
import { IOS } from './permissions.ios'

export const PERMISSIONS = Object.freeze({ ANDROID, IOS } as const)
