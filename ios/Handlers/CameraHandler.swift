// Ported from react-native-permissions ios/Camera/RNPermissionHandlerCamera.mm (MIT). See UPSTREAM.md.
#if PERMISSION_Camera
import AVFoundation

struct CameraHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSCameraUsageDescription"] }

  func currentStatus() async -> IOSStatus {
    switch AVCaptureDevice.authorizationStatus(for: .video) {
    case .notDetermined: return .notDetermined
    case .restricted: return .restricted
    case .denied: return .denied
    case .authorized: return .authorized
    @unknown default: return .notAvailable
    }
  }

  func request() async -> IOSStatus {
    let granted = await AVCaptureDevice.requestAccess(for: .video)
    return granted ? .authorized : await currentStatus()
  }
}
#endif
