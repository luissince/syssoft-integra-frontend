use serialport::SerialPortType;

use crate::scale::models::SerialDevice;

pub fn list_serial_ports() -> Result<Vec<SerialDevice>, String> {
    // 1. Obtener puertos seriales.
    let ports = match serialport::available_ports() {
        Ok(ports) => ports,
        Err(_) => return Err("Error obteniendo puertos".to_string()),
    };

    // 2. Filtrar puertos.
    let ports: Vec<_> = ports
        .iter()
        .filter(|port| {
            #[cfg(target_os = "macos")]
            {
                port.port_name.starts_with("/dev/cu.")
            }

            #[cfg(not(target_os = "macos"))]
            {
                true
            }
        })
        .collect();

    // 3. Comprobar si existen dispositivos.
    if ports.is_empty() {
        return Err("No se encontraron dispositivos.".to_string());
    }

    // 4. Convertir a nuestro modelo.
    let devices = ports
        .iter()
        .map(|port| {
            let mut device = SerialDevice {
                port_name: port.port_name.clone(),
                device_type: "unknown".into(),
                manufacturer: None,
                product: None,
                vendor_id: None,
                product_id: None,
            };

            match &port.port_type {
                SerialPortType::UsbPort(info) => {
                    device.device_type = "usb".into();
                    device.manufacturer = info.manufacturer.clone();
                    device.product = info.product.clone();
                    device.vendor_id = Some(info.vid);
                    device.product_id = Some(info.pid);
                }

                SerialPortType::BluetoothPort => {
                    device.device_type = "bluetooth".into();
                }

                SerialPortType::PciPort => {
                    device.device_type = "pci".into();
                }

                SerialPortType::Unknown => {}
            }

            return device;
        })
        .collect();

    // 5. Devolver resultado.
    Ok(devices)
}
