// Ported from react-native-permissions ios/PhotoLibrary/RNPermissionHandlerPhotoLibrary.mm (MIT). See UPSTREAM.md.
#if PERMISSION_PhotoLibrary
import Photos

struct PhotoLibraryHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSPhotoLibraryUsageDescription"] }

  func currentStatus() async -> IOSStatus {
    switch PHPhotoLibrary.authorizationStatus(for: .readWrite) {
    case .notDetermined: return .notDetermined
    case .restricted: return .restricted
    case .denied: return .denied
    case .limited: return .limited
    case .authorized: return .authorized
    @unknown default: return .notAvailable
    }
  }

  func request() async -> IOSStatus {
    _ = await PHPhotoLibrary.requestAuthorization(for: .readWrite)
    return await currentStatus()
  }
}
#endif
