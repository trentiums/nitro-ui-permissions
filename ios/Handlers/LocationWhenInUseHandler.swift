// Ported from react-native-permissions ios/LocationWhenInUse/RNPermissionHandlerLocationWhenInUse.mm (MIT).
// See UPSTREAM.md.
#if PERMISSION_LocationWhenInUse
import CoreLocation

struct LocationWhenInUseHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSLocationWhenInUseUsageDescription"] }

  static func convert(_ status: CLAuthorizationStatus) -> IOSStatus {
    switch status {
    case .notDetermined: return .notDetermined
    case .restricted: return .restricted
    case .denied: return .denied
    case .authorizedWhenInUse, .authorizedAlways: return .authorized
    @unknown default: return .notAvailable
    }
  }

  func currentStatus() async -> IOSStatus {
    // Reading the status can block on an XPC call, so never do it on the main thread.
    await Task.detached { Self.convert(CLLocationManager().authorizationStatus) }.value
  }

  func request() async -> IOSStatus {
    await LocationRequester().request()
  }
}

/// CLLocationManager must be created, retained and driven from the main thread.
@MainActor
final class LocationRequester: NSObject, @preconcurrency CLLocationManagerDelegate {
  private var manager: CLLocationManager?
  private var continuation: CheckedContinuation<IOSStatus, Never>?

  func request() async -> IOSStatus {
    let manager = CLLocationManager()
    let status = manager.authorizationStatus
    if status != .notDetermined { return LocationWhenInUseHandler.convert(status) }
    self.manager = manager
    return await withCheckedContinuation { continuation in
      self.continuation = continuation
      manager.delegate = self
      manager.requestWhenInUseAuthorization()
    }
  }

  func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
    guard manager.authorizationStatus != .notDetermined, let continuation else { return }
    let status = LocationWhenInUseHandler.convert(manager.authorizationStatus)
    manager.delegate = nil
    self.manager = nil
    self.continuation = nil
    continuation.resume(returning: status)
  }
}
#endif
