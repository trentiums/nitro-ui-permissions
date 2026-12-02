import Foundation
import UIKit

/// Some iOS statuses cannot be told apart without remembering that we already asked (as upstream).
enum RequestedFlags {
  private static let key = "@NitroUIPermissions:Requested"

  static func contains(_ id: String) -> Bool {
    UserDefaults.standard.stringArray(forKey: key)?.contains(id) ?? false
  }

  static func add(_ id: String) {
    guard !contains(id) else { return }
    let requested = UserDefaults.standard.stringArray(forKey: key) ?? []
    UserDefaults.standard.set(requested + [id], forKey: key)
  }
}

enum AppState {
  static func nextActivation() async {
    for await _ in NotificationCenter.default.notifications(named: UIApplication.didBecomeActiveNotification) {
      return
    }
  }

  @MainActor
  static func waitUntilActive() async {
    if UIApplication.shared.applicationState != .active { await nextActivation() }
  }

  @MainActor
  static func topViewController() -> UIViewController? {
    let windows = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap(\.windows)
    var controller = (windows.first(where: \.isKeyWindow) ?? windows.first)?.rootViewController
    while let presented = controller?.presentedViewController { controller = presented }
    return controller
  }
}
