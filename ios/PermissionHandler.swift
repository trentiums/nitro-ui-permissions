// Ported from react-native-permissions (MIT, Copyright (c) 2019 Mathieu Acthernoene).
// See UPSTREAM.md. The handler contract mirrors RNPermissionHandler.

import Foundation

/// Native iOS authorization states, before they are mapped to the public status strings.
enum IOSStatus: Sendable {
  case notAvailable, notDetermined, restricted, denied, authorized, limited

  /// Same mapping as upstream `stringForStatus:`.
  var string: String {
    switch self {
    case .notAvailable, .restricted: return "unavailable"
    case .notDetermined: return "denied"
    case .denied: return "blocked"
    case .limited: return "limited"
    case .authorized: return "granted"
    }
  }
}

struct PermissionsError: Error, LocalizedError, Sendable {
  let code: String
  let message: String
  var errorDescription: String? { "[\(code)] \(message)" }
}

protocol PermissionHandler: Sendable {
  /// Info.plist keys that must exist before the OS prompt is shown.
  static var usageDescriptionKeys: [String] { get }
  func currentStatus() async -> IOSStatus
  /// Shows the system prompt (if possible) and returns the resulting status.
  func request() async throws -> IOSStatus
}

enum PermissionHandlers {
  static func handler(for permission: String) -> (any PermissionHandler)? {
    switch permission {
    #if PERMISSION_AppTrackingTransparency
      case "ios.permission.APP_TRACKING_TRANSPARENCY": return AppTrackingTransparencyHandler()
    #endif
    #if PERMISSION_Bluetooth
      case "ios.permission.BLUETOOTH": return BluetoothHandler()
    #endif
    #if PERMISSION_Calendars
      case "ios.permission.CALENDARS": return CalendarsHandler()
    #endif
    #if PERMISSION_CalendarsWriteOnly
      case "ios.permission.CALENDARS_WRITE_ONLY": return CalendarsWriteOnlyHandler()
    #endif
    #if PERMISSION_Camera
      case "ios.permission.CAMERA": return CameraHandler()
    #endif
    #if PERMISSION_Contacts
      case "ios.permission.CONTACTS": return ContactsHandler()
    #endif
    #if PERMISSION_FaceID
      case "ios.permission.FACE_ID": return FaceIDHandler()
    #endif
    #if PERMISSION_LocationAlways
      case "ios.permission.LOCATION_ALWAYS": return LocationAlwaysHandler()
    #endif
    #if PERMISSION_LocationWhenInUse
      case "ios.permission.LOCATION_WHEN_IN_USE": return LocationWhenInUseHandler()
    #endif
    #if PERMISSION_MediaLibrary
      case "ios.permission.MEDIA_LIBRARY": return MediaLibraryHandler()
    #endif
    #if PERMISSION_Microphone
      case "ios.permission.MICROPHONE": return MicrophoneHandler()
    #endif
    #if PERMISSION_Motion
      case "ios.permission.MOTION": return MotionHandler()
    #endif
    #if PERMISSION_PhotoLibrary
      case "ios.permission.PHOTO_LIBRARY": return PhotoLibraryHandler()
    #endif
    #if PERMISSION_PhotoLibraryAddOnly
      case "ios.permission.PHOTO_LIBRARY_ADD_ONLY": return PhotoLibraryAddOnlyHandler()
    #endif
    #if PERMISSION_Reminders
      case "ios.permission.REMINDERS": return RemindersHandler()
    #endif
    #if PERMISSION_Siri
      case "ios.permission.SIRI": return SiriHandler()
    #endif
    #if PERMISSION_SpeechRecognition
      case "ios.permission.SPEECH_RECOGNITION": return SpeechRecognitionHandler()
    #endif
    #if PERMISSION_StoreKit
      case "ios.permission.STOREKIT": return StoreKitHandler()
    #endif
    default: return nil
    }
  }

  /// Throws instead of letting iOS terminate the app when a usage description is missing.
  static func assertUsageKeys(_ keys: [String]) throws {
    for key in keys where Bundle.main.object(forInfoDictionaryKey: key) == nil {
      throw PermissionsError(
        code: "E_MISSING_USAGE_DESCRIPTION",
        message: "Missing \"\(key)\" in Info.plist. iOS would terminate the app when requesting this permission.")
    }
  }
}

/// Runs requests one at a time so two system dialogs never overlap.
actor RequestQueue {
  static let shared = RequestQueue()
  private var busy = false
  private var waiters: [CheckedContinuation<Void, Never>] = []

  func run<T: Sendable>(_ operation: @Sendable () async throws -> T) async rethrows -> T {
    if busy { await withCheckedContinuation { waiters.append($0) } }
    busy = true
    defer {
      if waiters.isEmpty { busy = false } else { waiters.removeFirst().resume() }
    }
    return try await operation()
  }
}
