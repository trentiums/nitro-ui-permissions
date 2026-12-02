// Ported from react-native-permissions ios/Motion/RNPermissionHandlerMotion.mm (MIT). See UPSTREAM.md.
#if PERMISSION_Motion
import CoreMotion

struct MotionHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSMotionUsageDescription"] }

  func currentStatus() async -> IOSStatus {
    guard CMMotionActivityManager.isActivityAvailable() else { return .notAvailable }
    switch CMMotionActivityManager.authorizationStatus() {
    case .notDetermined: return .notDetermined
    case .restricted: return .restricted
    case .denied: return .denied
    case .authorized: return .authorized
    @unknown default: return .notAvailable
    }
  }

  func request() async throws -> IOSStatus {
    guard CMMotionActivityManager.isActivityAvailable() else { return .notAvailable }
    let manager = CMMotionActivityManager()
    let queue = OperationQueue()
    queue.maxConcurrentOperationCount = 1
    return try await withCheckedThrowingContinuation { continuation in
      let now = Date()
      // Querying is what triggers the prompt.
      manager.queryActivityStarting(from: now, to: now, to: queue) { activities, error in
        withExtendedLifetime(manager) {
          if let error = error as NSError? {
            let denied = [CMErrorNotAuthorized, CMErrorMotionActivityNotAuthorized].map { Int($0.rawValue) }
            if denied.contains(error.code) { continuation.resume(returning: .denied) }
            else { continuation.resume(throwing: error) }
          } else {
            continuation.resume(returning: activities == nil ? .notDetermined : .authorized)
          }
        }
      }
    }
  }
}
#endif
