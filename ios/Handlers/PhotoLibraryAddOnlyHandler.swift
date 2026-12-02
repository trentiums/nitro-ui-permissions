// Ported from react-native-permissions ios/PhotoLibraryAddOnly/RNPermissionHandlerPhotoLibraryAddOnly.mm (MIT). See UPSTREAM.md.
#if PERMISSION_PhotoLibraryAddOnly
import Photos

struct PhotoLibraryAddOnlyHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSPhotoLibraryAddUsageDescription"] }

  func currentStatus() async -> IOSStatus {
    switch PHPhotoLibrary.authorizationStatus(for: .addOnly) {
    case .notDetermined: return .notDetermined
    case .restricted: return .restricted
    case .denied: return .denied
    case .limited: return .limited
    case .authorized: return .authorized
    @unknown default: return .notAvailable
    }
  }

  func request() async throws -> IOSStatus {
    _ = await PHPhotoLibrary.requestAuthorization(for: .addOnly)
    return await currentStatus()
  }
}
#endif
