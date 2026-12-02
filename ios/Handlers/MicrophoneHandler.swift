// Ported from react-native-permissions ios/Microphone/RNPermissionHandlerMicrophone.mm (MIT). See UPSTREAM.md.
#if PERMISSION_Microphone
import AVFoundation

struct MicrophoneHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSMicrophoneUsageDescription"] }

  func currentStatus() async -> IOSStatus {
    // iOS 17+ uses AVAudioApplication; the package floor is iOS 16 so keep the legacy path.
    if #available(iOS 17.0, *) {
      switch AVAudioApplication.shared.recordPermission {
      case .undetermined: return .notDetermined
      case .denied: return .denied
      case .granted: return .authorized
      @unknown default: return .notAvailable
      }
    }
    return legacyStatus()
  }

  func request() async -> IOSStatus {
    let granted: Bool
    if #available(iOS 17.0, *) {
      granted = await AVAudioApplication.requestRecordPermission()
    } else {
      granted = await Self.legacyRequest()
    }
    return granted ? .authorized : await currentStatus()
  }

  @available(iOS, deprecated: 17.0)
  private func legacyStatus() -> IOSStatus {
    switch AVAudioSession.sharedInstance().recordPermission {
    case .undetermined: return .notDetermined
    case .denied: return .denied
    case .granted: return .authorized
    @unknown default: return .notAvailable
    }
  }

  @available(iOS, deprecated: 17.0)
  private static func legacyRequest() async -> Bool {
    await withCheckedContinuation { continuation in
      AVAudioSession.sharedInstance().requestRecordPermission { continuation.resume(returning: $0) }
    }
  }
}
#endif
