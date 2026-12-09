use std::time::Duration;

use rusb::{Context, DeviceHandle, UsbContext};

use crate::escpos::{
    models::{PrinterInfo},
};

pub fn send_to_printer(
    // handle: &DeviceHandle<Context>
    printer_info: &PrinterInfo,
    data: &[u8],
) -> Result<(), String> {
    // let endpoint = printer_info.endpoint_out.ok_or("Endpoint OUT no disponible")?;

    // write_all_bulk(handle, endpoint, data)
    //     .map_err(|e| format!("Error enviando datos a la impresora: {e}"))?;

    // Ok(())

    let endpoint = printer_info
        .endpoint_out
        .ok_or("Endpoint OUT no disponible")?;

    let context = Context::new().map_err(|e| format!("Error creando contexto USB: {e}"))?;

    let devices = context
        .devices()
        .map_err(|e| format!("Error listando USB: {e}"))?;

    let device = devices
        .iter()
        .find(|device| {
            device.bus_number() == printer_info.bus && device.address() == printer_info.address
        })
        .ok_or("Impresora no encontrada")?;

    let handle = device
        .open()
        .map_err(|e| format!("Error abriendo USB: {e}"))?;

    handle
        .claim_interface(printer_info.interface)
        .map_err(|e| format!("Error reclamando interfaz: {e}"))?;

    // Enviar datos
    let result = write_all_bulk(&handle, endpoint, data);

    // Liberar interfaz
    let release_result: Result<(), rusb::Error> = handle.release_interface(printer_info.interface);

    result.map_err(|e| format!("Error al imprimir: {e}"))?;
    release_result.map_err(|e| format!("Error cerrar conexión: {e}"))?;

    Ok(())
}

fn write_all_bulk(
    handle: &DeviceHandle<Context>,
    endpoint: u8,
    data: &[u8],
) -> Result<(), rusb::Error> {
    for chunk in data.chunks(4096) {
        let mut remaining = chunk;

        while !remaining.is_empty() {
            let written = handle.write_bulk(endpoint, remaining, Duration::from_secs(5))?;

            if written == 0 {
                return Err(rusb::Error::Io);
            }

            remaining = &remaining[written..];
        }
    }

    Ok(())
}
