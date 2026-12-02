// Ported from react-native-permissions ios/Reminders/RNPermissionHandlerReminders.mm (MIT). See UPSTREAM.md.
#if PERMISSION_Reminders
import EventKit

struct RemindersHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSRemindersFullAccessUsageDescription"] }

  func currentStatus() async -> IOSStatus {
    switch EKEventStore.authorizationStatus(for: .reminder).rawValue {
    case 0: return .notDetermined
    case 1: return .restricted
    case 2, 4: return .denied
    case 3: return .authorized
    default: return .notAvailable
    }
  }

  func request() async throws -> IOSStatus {
    let store = EKEventStore()
    let granted: Bool
    if #available(iOS 17.0, *) {
      granted = try await store.requestFullAccessToReminders()
    } else {
      granted = try await store.requestAccess(to: .reminder)
    }
    return granted ? .authorized : await currentStatus()
  }
}
#endif
