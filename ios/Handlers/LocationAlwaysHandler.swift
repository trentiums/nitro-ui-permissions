// Ported from react-native-permissions ios/LocationAlways/RNPermissionHandlerLocationAlways.mm (MIT). See UPSTREAM.md.
#if PERMISSION_LocationAlways
import CoreLocation
import UIKit

struct LocationAlwaysHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] {
    ["NSLocationAlwaysAndWhenInUseUsageDescription", "NSLocationWhenInUseUsageDescription"]
  }
  static let id = "ios.permission.LOCATION_ALWAYS"

  static func convert(_ status: CLAuthorizationStatus) -> IOSStatus {
    switch status {
    case .notDetermined: return .notDetermined
    case .restricted: return .restricted
    case .authorizedWhenInUse: return RequestedFlags.contains(id) ? .denied : .notDetermined
    case .denied: return .denied
    case .authorizedAlways: return .authorized
    @unknown default: return .notAvailable
    }
  }

  func currentStatus() async -> IOSStatus {
    await Task.detached { Self.convert(CLLocationManager().authorizationStatus) }.value
  }

  func request() async throws -> IOSStatus {
    await AppState.waitUntilActive()
    return await LocationAlwaysRequester().request()
  }
}

@MainActor
final class LocationAlwaysRequester: NSObject, @preconcurrency CLLocationManagerDelegate {
  private var manager: CLLocationManager?
  private var continuation: CheckedContinuation<IOSStatus, Never>?
  private var watchingForPrompt = false
  private var observers: [NSObjectProtocol] = []

  func request() async -> IOSStatus {
    let manager = CLLocationManager()
    let status = manager.authorizationStatus
    if status != .notDetermined && status != .authorizedWhenInUse {
      return LocationAlwaysHandler.convert(status)
    }
    self.manager = manager
    return await withCheckedContinuation { continuation in
      self.continuation = continuation
      if status == .authorizedWhenInUse {
        // The upgrade prompt may not appear at all; detect that by the app staying active.
        watchingForPrompt = true
        observe(UIApplication.willResignActiveNotification) { [weak self] in
          guard let self else { return }
          self.watchingForPrompt = false
          self.removeObservers()
          self.observe(UIApplication.didBecomeActiveNotification) { [weak self] in self?.finish() }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { [weak self] in
          if self?.watchingForPrompt == true { self?.finish() }
        }
      }
      manager.delegate = self
      manager.requestAlwaysAuthorization()
    }
  }

  func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
    if manager.authorizationStatus != .notDetermined && !watchingForPrompt && observers.isEmpty { finish() }
  }

  private func observe(_ name: Notification.Name, _ handler: @escaping @MainActor () -> Void) {
    observers.append(NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { _ in
      MainActor.assumeIsolated { handler() }
    })
  }

  private func removeObservers() {
    observers.forEach { NotificationCenter.default.removeObserver($0) }
    observers = []
  }

  private func finish() {
    watchingForPrompt = false
    removeObservers()
    guard let manager, let continuation else { return }
    let status = manager.authorizationStatus
    manager.delegate = nil
    self.manager = nil
    self.continuation = nil
    RequestedFlags.add(LocationAlwaysHandler.id)
    continuation.resume(returning: LocationAlwaysHandler.convert(status))
  }
}
#endif
