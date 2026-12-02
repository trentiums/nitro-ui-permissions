// Ported from react-native-permissions ios/SpeechRecognition/RNPermissionHandlerSpeechRecognition.mm (MIT). See UPSTREAM.md.
#if PERMISSION_SpeechRecognition
import Speech

struct SpeechRecognitionHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSSpeechRecognitionUsageDescription"] }

  func currentStatus() async -> IOSStatus {
    switch SFSpeechRecognizer.authorizationStatus() {
    case .notDetermined: return .notDetermined
    case .restricted: return .restricted
    case .denied: return .denied
    case .authorized: return .authorized
    @unknown default: return .notAvailable
    }
  }

  func request() async throws -> IOSStatus {
    await withCheckedContinuation { continuation in
      SFSpeechRecognizer.requestAuthorization { _ in continuation.resume() }
    }
    return await currentStatus()
  }
}
#endif
