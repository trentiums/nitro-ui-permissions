// Ported from react-native-permissions ios/CalendarsWriteOnly/RNPermissionHandlerCalendarsWriteOnly.mm (MIT). See UPSTREAM.md.
#if PERMISSION_CalendarsWriteOnly
import EventKit

struct CalendarsWriteOnlyHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSCalendarsWriteOnlyAccessUsageDescription"] }

  func currentStatus() async -> IOSStatus {
    switch EKEventStore.authorizationStatus(for: .event).rawValue {
    case 0: return .notDetermined
    case 1: return .restricted
    case 2: return .denied
    case 3, 4: return .authorized
    default: return .notAvailable
    }
  }

  func request() async throws -> IOSStatus {
    let store = EKEventStore()
    let granted: Bool
    if #available(iOS 17.0, *) {
      granted = try await store.requestWriteOnlyAccessToEvents()
    } else {
      granted = try await store.requestAccess(to: .event)
    }
    return granted ? .authorized : await currentStatus()
  }
}
#endif
