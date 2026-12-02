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
  func request() async -> IOSStatus
}

enum PermissionHandlers {
  static func handler(for permission: String) -> (any PermissionHandler)? {
    switch permission {
    case "ios.permission.CAMERA": return CameraHandler()
    case "ios.permission.MICROPHONE": return MicrophoneHandler()
    case "ios.permission.PHOTO_LIBRARY": return PhotoLibraryHandler()
    case "ios.permission.LOCATION_WHEN_IN_USE": return LocationWhenInUseHandler()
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
