// Ported from react-native-permissions ios/LocationAccuracy/RNPermissionHandlerLocationAccuracy.mm (MIT). See UPSTREAM.md.
#if PERMISSION_LocationAccuracy
import CoreLocation

enum LocationAccuracy {
  private static let keys = ["NSLocationTemporaryUsageDescriptionDictionary"]

  @MainActor
  private static func authorizedManager(_ code: String) throws -> CLLocationManager {
    try PermissionHandlers.assertUsageKeys(keys)
    let manager = CLLocationManager()
    switch manager.authorizationStatus {
    case .authorizedWhenInUse, .authorizedAlways: return manager
    case .notDetermined:
      throw PermissionsError(code: code, message: "Location permission hasn't been requested first")
    default:
      throw PermissionsError(code: code, message: "Location permission has been blocked by the user")
    }
  }

  private static func name(_ accuracy: CLAccuracyAuthorization) -> String {
    accuracy == .fullAccuracy ? "full" : "reduced"
  }

  @MainActor
  static func check() throws -> String {
    name(try authorizedManager("cannot_check_location_accuracy").accuracyAuthorization)
  }

  @MainActor
  static func request(purposeKey: String) async throws -> String {
    let manager = try authorizedManager("cannot_request_location_accuracy")
    if manager.accuracyAuthorization == .fullAccuracy { return "full" }
    try await manager.requestTemporaryFullAccuracyAuthorization(withPurposeKey: purposeKey)
    return name(manager.accuracyAuthorization)
  }
}
#endif
