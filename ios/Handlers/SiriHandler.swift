// Ported from react-native-permissions ios/Siri/RNPermissionHandlerSiri.mm (MIT). See UPSTREAM.md.
#if PERMISSION_Siri
import Intents

struct SiriHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSSiriUsageDescription"] }

  func currentStatus() async -> IOSStatus {
    switch INPreferences.siriAuthorizationStatus() {
    case .notDetermined: return .notDetermined
    case .restricted: return .restricted
    case .denied: return .denied
    case .authorized: return .authorized
    @unknown default: return .notAvailable
    }
  }

  func request() async throws -> IOSStatus {
    await withCheckedContinuation { continuation in
      INPreferences.requestSiriAuthorization { _ in continuation.resume() }
    }
    return await currentStatus()
  }
}
#endif
