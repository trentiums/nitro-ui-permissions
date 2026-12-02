// Ported from react-native-permissions ios/Calendars/RNPermissionHandlerCalendars.mm (MIT). See UPSTREAM.md.
#if PERMISSION_Calendars
import EventKit

struct CalendarsHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSCalendarsFullAccessUsageDescription"] }
  private static let id = "ios.permission.CALENDARS"

  func currentStatus() async -> IOSStatus {
    // Raw values keep this valid on iOS 16: 3 = authorized/fullAccess, 4 = writeOnly (iOS 17).
    switch EKEventStore.authorizationStatus(for: .event).rawValue {
    case 0: return .notDetermined
    case 1: return .restricted
    case 2: return .denied
    case 3: return .authorized
    case 4: return RequestedFlags.contains(Self.id) ? .denied : .notDetermined
    default: return .notAvailable
    }
  }

  func request() async throws -> IOSStatus {
    let store = EKEventStore()
    let granted: Bool
    if #available(iOS 17.0, *) {
      granted = try await store.requestFullAccessToEvents()
    } else {
      granted = try await store.requestAccess(to: .event)
    }
    RequestedFlags.add(Self.id)
    return granted ? .authorized : await currentStatus()
  }
}
#endif
