// Ported from react-native-permissions ios/StoreKit/RNPermissionHandlerStoreKit.mm (MIT). See UPSTREAM.md.
#if PERMISSION_StoreKit
import StoreKit

struct StoreKitHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSAppleMusicUsageDescription"] }

  func currentStatus() async -> IOSStatus {
    #if targetEnvironment(simulator)
      return .notAvailable
    #else
    switch SKCloudServiceController.authorizationStatus() {
    case .notDetermined: return .notDetermined
    case .restricted: return .restricted
    case .denied: return .denied
    case .authorized: return .authorized
    @unknown default: return .notAvailable
    }
    #endif
  }

  func request() async throws -> IOSStatus {
    await withCheckedContinuation { continuation in
      SKCloudServiceController.requestAuthorization { _ in continuation.resume() }
    }
    return await currentStatus()
  }
}
#endif
