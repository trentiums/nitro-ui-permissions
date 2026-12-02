// Ported from react-native-permissions openPhotoPicker (MIT). See UPSTREAM.md.
#if PERMISSION_PhotoLibrary
import Photos
import PhotosUI
import UIKit

enum PhotoPicker {
  @MainActor
  static func open() async throws {
    let code = "cannot_open_limited_picker"
    guard PHPhotoLibrary.authorizationStatus(for: .readWrite) == .limited else {
      throw PermissionsError(code: code, message: "Photo library permission isn't limited")
    }
    guard let presenter = AppState.topViewController() else {
      throw PermissionsError(code: code, message: "No view controller to present from")
    }
    _ = await PHPhotoLibrary.shared().presentLimitedLibraryPicker(from: presenter)
  }
}
#endif
