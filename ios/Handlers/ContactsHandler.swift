// Ported from react-native-permissions ios/Contacts/RNPermissionHandlerContacts.mm (MIT). See UPSTREAM.md.
#if PERMISSION_Contacts
import Contacts
import ContactsUI
import SwiftUI
import UIKit

struct ContactsHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSContactsUsageDescription"] }

  func currentStatus() async -> IOSStatus {
    // Raw values keep this valid before iOS 18: 4 = limited.
    switch CNContactStore.authorizationStatus(for: .contacts).rawValue {
    case 0: return .notDetermined
    case 1: return .restricted
    case 2: return .denied
    case 3: return .authorized
    case 4: return .limited
    default: return .notAvailable
    }
  }

  func request() async throws -> IOSStatus {
    do {
      _ = try await CNContactStore().requestAccess(for: .contacts)
    } catch let error as NSError where error.code == 100 {
      // 100 = access denied; reported through the status below.
    }
    // `granted` is true for both full and limited access, so read the status.
    return await currentStatus()
  }
}

/// iOS 18 limited-access picker. Resolves when the picker is dismissed.
@available(iOS 18.0, *)
private struct ContactPickerHost: View {
  @State private var presented = false
  let done: () -> Void

  var body: some View {
    Color.clear
      .contactAccessPicker(isPresented: $presented) { _ in }
      .onAppear { presented = true }
      .onChange(of: presented) { _, visible in if !visible { done() } }
  }
}

enum ContactPicker {
  @MainActor
  static func open() async throws {
    let code = "cannot_open_limited_picker"
    guard #available(iOS 18.0, *) else {
      throw PermissionsError(code: code, message: "Only available on iOS 18 or higher")
    }
    guard CNContactStore.authorizationStatus(for: .contacts) == .limited else {
      throw PermissionsError(code: code, message: "Contacts permission isn't limited")
    }
    guard let presenter = AppState.topViewController() else {
      throw PermissionsError(code: code, message: "No view controller to present from")
    }
    await withCheckedContinuation { (continuation: CheckedContinuation<Void, Never>) in
      var host: UIViewController?
      let controller = UIHostingController(rootView: ContactPickerHost {
        host?.dismiss(animated: false)
        host = nil
        continuation.resume()
      })
      controller.modalPresentationStyle = .overCurrentContext
      controller.view.backgroundColor = .clear
      host = controller
      presenter.present(controller, animated: false)
    }
  }
}
#endif
