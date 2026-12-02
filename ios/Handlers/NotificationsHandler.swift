// Ported from react-native-permissions ios/Notifications/RNPermissionHandlerNotifications.mm (MIT).
// See UPSTREAM.md.
import UIKit
import UserNotifications

enum NotificationsHandler {
  static func convert(_ status: UNAuthorizationStatus) -> IOSStatus {
    switch status {
    case .notDetermined: return .notDetermined
    case .denied: return .denied
    case .ephemeral: return .limited
    case .authorized, .provisional: return .authorized
    @unknown default: return .notAvailable
    }
  }

  static func convert(_ settings: UNNotificationSettings) -> [String: Bool] {
    var result: [String: Bool] = ["provisional": settings.authorizationStatus == .provisional]
    func put(_ key: String, _ setting: UNNotificationSetting) {
      if setting != .notSupported { result[key] = setting == .enabled }
    }
    put("badge", settings.badgeSetting)
    result["providesAppSettings"] = settings.providesAppNotificationSettings
    put("alert", settings.alertSetting)
    put("sound", settings.soundSetting)
    put("lockScreen", settings.lockScreenSetting)
    put("carPlay", settings.carPlaySetting)
    put("notificationCenter", settings.notificationCenterSetting)
    put("criticalAlert", settings.criticalAlertSetting)
    return result
  }

  static func check() async -> (IOSStatus, [String: Bool]) {
    let settings = await UNUserNotificationCenter.current().notificationSettings()
    return (convert(settings.authorizationStatus), convert(settings))
  }

  static func request(options: [String]) async throws -> (IOSStatus, [String: Bool]) {
    var types: UNAuthorizationOptions = []
    let map: [(String, UNAuthorizationOptions)] = [
      ("alert", .alert), ("badge", .badge), ("sound", .sound), ("carPlay", .carPlay),
      ("criticalAlert", .criticalAlert), ("provisional", .provisional),
      ("providesAppSettings", .providesAppNotificationSettings),
    ]
    for (name, option) in map where options.contains(name) { types.insert(option) }
    if types.isEmpty { types = [.alert, .badge, .sound] }  // upstream default

    let granted = try await UNUserNotificationCenter.current().requestAuthorization(options: types)
    if granted { await MainActor.run { UIApplication.shared.registerForRemoteNotifications() } }
    return await check()
  }
}
