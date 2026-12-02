// Ported from react-native-permissions ios/FaceID/RNPermissionHandlerFaceID.mm (MIT). See UPSTREAM.md.
#if PERMISSION_FaceID
import LocalAuthentication

struct FaceIDHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSFaceIDUsageDescription"] }
  private static let id = "ios.permission.FACE_ID"

  /// nil when Face ID can be evaluated; otherwise the final status.
  private static func blocker(_ context: LAContext) -> IOSStatus? {
    var error: NSError?
    _ = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
    guard context.biometryType == .faceID else { return .notAvailable }
    guard let error else { return nil }
    return error.code == LAError.biometryNotAvailable.rawValue ? .denied : .notAvailable
  }

  func currentStatus() async -> IOSStatus {
    if let status = Self.blocker(LAContext()) { return status }
    return RequestedFlags.contains(Self.id) ? .authorized : .notDetermined
  }

  func request() async throws -> IOSStatus {
    let context = LAContext()
    if let status = Self.blocker(context) { return status }
    let reason = Bundle.main.object(forInfoDictionaryKey: "NSFaceIDUsageDescription") as? String ?? ""
    // Start listening before the prompt so the reactivation cannot be missed.
    let reactivated = Task { await AppState.nextActivation() }
    await Task.yield()
    context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: reason) { _, _ in }
    // As upstream: only the permission prompt is wanted, so cancel the authentication right away.
    try await Task.sleep(nanoseconds: 50_000_000)
    context.invalidate()
    await reactivated.value
    RequestedFlags.add(Self.id)
    return await currentStatus()
  }
}
#endif
