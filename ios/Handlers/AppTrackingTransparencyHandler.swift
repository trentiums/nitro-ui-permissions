// Ported from react-native-permissions ios/AppTrackingTransparency/RNPermissionHandlerAppTrackingTransparency.mm (MIT). See UPSTREAM.md.
#if PERMISSION_AppTrackingTransparency
import AppTrackingTransparency
import UIKit

struct AppTrackingTransparencyHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSUserTrackingUsageDescription"] }

  static func convert(_ status: ATTrackingManager.AuthorizationStatus) -> IOSStatus {
    switch status {
    case .notDetermined: return .notDetermined
    case .restricted: return .restricted
    case .denied: return .denied
    case .authorized: return .authorized
    @unknown default: return .notAvailable
    }
  }

  func currentStatus() async -> IOSStatus { Self.convert(ATTrackingManager.trackingAuthorizationStatus) }

  func request() async throws -> IOSStatus {
    // iOS silently ignores the request unless the app is active.
    await AppState.waitUntilActive()
    return Self.convert(await ATTrackingManager.requestTrackingAuthorization())
  }
}
#endif
