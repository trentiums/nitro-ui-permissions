// Port of react-native-permissions' RNPermissions.mm (MIT). See UPSTREAM.md.
internal import NitroModules
import UIKit

final class HybridPermissionsNative: HybridPermissionsNativeSpec {
  private static let unavailable = "unavailable"

  private func status(of permission: String) async -> String {
    guard let handler = PermissionHandlers.handler(for: permission) else { return Self.unavailable }
    return await handler.currentStatus().string
  }

  private func requestOne(_ permission: String) async throws -> String {
    guard let handler = PermissionHandlers.handler(for: permission) else { return Self.unavailable }
    // Never prompt (and never trigger the OS kill) when the app is missing its usage description.
    try PermissionHandlers.assertUsageKeys(type(of: handler).usageDescriptionKeys)
    let current = await handler.currentStatus()
    // Only an undetermined permission can show a prompt; everything else is final.
    guard current == .notDetermined else { return current.string }
    return try await handler.request().string
  }

  func check(permission: String) throws -> any Promise<String> {
    return .async { await self.status(of: permission) }
  }

  func request(permission: String) throws -> any Promise<String> {
    return .async { try await RequestQueue.shared.run { try await self.requestOne(permission) } }
  }

  func checkMultiple(permissions: [String]) throws -> any Promise<Dictionary<String, String>> {
    return .async {
      var output: [String: String] = [:]
      for permission in Set(permissions) where !permission.isEmpty {
        output[permission] = await self.status(of: permission)
      }
      return output
    }
  }

  func requestMultiple(permissions: [String]) throws -> any Promise<Dictionary<String, String>> {
    return .async {
      try await RequestQueue.shared.run {
        var output: [String: String] = [:]
        var seen = Set<String>()
        for permission in permissions where !permission.isEmpty && seen.insert(permission).inserted {
          output[permission] = try await self.requestOne(permission)
        }
        return output
      }
    }
  }

  func checkNotifications() throws -> any Promise<NativeNotificationsResult> {
    return .async {
      let (status, settings) = await NotificationsHandler.check()
      return NativeNotificationsResult(status: status.string, settings: settings)
    }
  }

  func requestNotifications(options: [String]) throws -> any Promise<NativeNotificationsResult> {
    return .async {
      try await RequestQueue.shared.run {
        let (status, settings) = try await NotificationsHandler.request(options: options)
        return NativeNotificationsResult(status: status.string, settings: settings)
      }
    }
  }

  func openSettings(type: String) throws -> any Promise<Void> {
    return .async {
      let urlString =
        type == "notifications"
        ? UIApplication.openNotificationSettingsURLString : UIApplication.openSettingsURLString
      guard let url = URL(string: urlString) else {
        throw PermissionsError(code: "E_OPEN_SETTINGS", message: "Invalid settings URL")
      }
      await MainActor.run { UIApplication.shared.open(url, options: [:], completionHandler: nil) }
    }
  }

  func checkLocationAccuracy() throws -> any Promise<String> {
    return .async {
      #if PERMISSION_LocationAccuracy
        return try await LocationAccuracy.check()
      #else
        throw Self.notSetUp("LocationAccuracy")
      #endif
    }
  }

  func requestLocationAccuracy(purposeKey: String) throws -> any Promise<String> {
    return .async {
      #if PERMISSION_LocationAccuracy
        return try await RequestQueue.shared.run { try await LocationAccuracy.request(purposeKey: purposeKey) }
      #else
        throw Self.notSetUp("LocationAccuracy")
      #endif
    }
  }

  func openPhotoPicker() throws -> any Promise<Void> {
    return .async {
      #if PERMISSION_PhotoLibrary
        try await PhotoPicker.open()
      #else
        throw Self.notSetUp("PhotoLibrary")
      #endif
    }
  }

  func openContactPicker() throws -> any Promise<Void> {
    return .async {
      #if PERMISSION_Contacts
        try await ContactPicker.open()
      #else
        throw Self.notSetUp("Contacts")
      #endif
    }
  }

  func canScheduleExactAlarms() throws -> any Promise<Bool> {
    return .async { throw PermissionsError(code: "E_UNSUPPORTED", message: "Only supported by Android 12 and above") }
  }

  func canUseFullScreenIntent() throws -> any Promise<Bool> {
    return .async { throw PermissionsError(code: "E_UNSUPPORTED", message: "Only supported by Android 14 and above") }
  }

  private static func notSetUp(_ name: String) -> PermissionsError {
    PermissionsError(
      code: "E_HANDLER_NOT_SET_UP",
      message: "Add \"\(name)\" to ios/nitro-ui-permissions.json, run `nitro-ui-permissions`, then `nitro-ui prepare`, and rebuild.")
  }

  func shouldShowRequestRationale(permission: String) throws -> any Promise<Bool> {
    return .async { false }  // Android-only concept
  }
}
