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
    return await handler.request().string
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

  func shouldShowRequestRationale(permission: String) throws -> any Promise<Bool> {
    return .async { false }  // Android-only concept
  }
}
