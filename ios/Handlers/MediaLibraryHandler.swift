// Ported from react-native-permissions ios/MediaLibrary/RNPermissionHandlerMediaLibrary.mm (MIT). See UPSTREAM.md.
#if PERMISSION_MediaLibrary
import MediaPlayer

struct MediaLibraryHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSAppleMusicUsageDescription"] }

  func currentStatus() async -> IOSStatus {
    switch MPMediaLibrary.authorizationStatus() {
    case .notDetermined: return .notDetermined
    case .restricted: return .restricted
    case .denied: return .denied
    case .authorized: return .authorized
    @unknown default: return .notAvailable
    }
  }

  func request() async throws -> IOSStatus {
    await withCheckedContinuation { continuation in
      MPMediaLibrary.requestAuthorization { _ in continuation.resume() }
    }
    return await currentStatus()
  }
}
#endif
