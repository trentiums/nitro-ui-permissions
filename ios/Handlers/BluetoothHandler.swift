// Ported from react-native-permissions ios/Bluetooth/RNPermissionHandlerBluetooth.mm (MIT). See UPSTREAM.md.
#if PERMISSION_Bluetooth
import CoreBluetooth

struct BluetoothHandler: PermissionHandler {
  static var usageDescriptionKeys: [String] { ["NSBluetoothAlwaysUsageDescription"] }

  static func authorization() -> IOSStatus {
    #if targetEnvironment(simulator)
      return .notAvailable
    #else
      switch CBManager.authorization {
      case .notDetermined: return .notDetermined
      case .restricted: return .restricted
      case .denied: return .denied
      case .allowedAlways: return .authorized
      @unknown default: return .notAvailable
      }
    #endif
  }

  func currentStatus() async -> IOSStatus { Self.authorization() }

  func request() async throws -> IOSStatus {
    #if targetEnvironment(simulator)
      return .notAvailable
    #else
      return await BluetoothRequester().request()
    #endif
  }
}

@MainActor
final class BluetoothRequester: NSObject, @preconcurrency CBPeripheralManagerDelegate {
  private var manager: CBPeripheralManager?
  private var continuation: CheckedContinuation<IOSStatus, Never>?

  func request() async -> IOSStatus {
    await withCheckedContinuation { continuation in
      self.continuation = continuation
      manager = CBPeripheralManager(delegate: self, queue: nil, options: [CBPeripheralManagerOptionShowPowerAlertKey: false])
    }
  }

  func peripheralManagerDidUpdateState(_ peripheral: CBPeripheralManager) {
    let status: IOSStatus
    switch peripheral.state {
    case .poweredOff, .resetting, .unsupported: status = .notAvailable
    case .unknown: status = .notDetermined
    case .unauthorized: status = .denied
    case .poweredOn: status = BluetoothHandler.authorization()
    @unknown default: status = .notAvailable
    }
    continuation?.resume(returning: status)
    continuation = nil
    manager = nil
  }
}
#endif
