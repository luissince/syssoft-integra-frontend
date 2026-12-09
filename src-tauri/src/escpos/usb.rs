use rusb::{Context, Direction, TransferType, UsbContext};

use crate::escpos::models::PrinterInfo;

pub fn list_usb_printers() -> rusb::Result<Vec<PrinterInfo>> {
    let context = Context::new()?;
    let devices = context.devices()?;

    let mut printers = Vec::new();

    for device in devices.iter() {
        let descriptor = device.device_descriptor()?;

        let config = match device.active_config_descriptor() {
            Ok(config) => config,
            Err(_) => continue,
        };

        for interface in config.interfaces() {
            for interface_desc in interface.descriptors() {
                // Interfaz USB de clase Printer
                if interface_desc.class_code() != 0x07 {
                    continue;
                }

                let endpoint_out = interface_desc
                    .endpoint_descriptors()
                    .find(|endpoint| {
                        endpoint.transfer_type() == TransferType::Bulk
                            && endpoint.direction() == Direction::Out
                    })
                    .map(|endpoint| endpoint.address());

                let (name, manufacturer) = match device.open() {
                    Ok(handle) => {
                        let name = handle
                            .read_product_string_ascii(&descriptor)
                            .unwrap_or_else(|_| "Desconocido".into());

                        let manufacturer = handle
                            .read_manufacturer_string_ascii(&descriptor)
                            .unwrap_or_else(|_| "Desconocido".into());

                        (
                            name.trim().to_string(),
                            manufacturer.trim().to_string(),
                        )
                    }
                    Err(_) => (
                        "Desconocido".into(),
                        "Desconocido".into(),
                    ),
                };

                printers.push(PrinterInfo {
                    name,
                    manufacturer,
                    vendor_id: descriptor.vendor_id(),
                    product_id: descriptor.product_id(),
                    bus: device.bus_number(),
                    address: device.address(),
                    interface: interface.number(),
                    endpoint_out,
                });
            }
        }
    }

    Ok(printers)
}