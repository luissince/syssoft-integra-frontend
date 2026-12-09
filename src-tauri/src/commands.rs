use std::sync::Arc;

use crate::escpos::manager::PrinterManager;
use crate::escpos::models::{PrintCommand, PrinterInfo, PrinterState};
use crate::escpos::usb;
use crate::models::{ConnectOutcome, PrinterAvailability};
use crate::scale::manager::ScaleManager;
use crate::scale::models::{ScaleConnectionInfo, SerialDevice};

use tauri::{AppHandle, State};

// ============================================================
// IMPRESORA USB
// ============================================================

/// Lista las impresoras USB disponibles.
///
/// Ejecuta la enumeración USB en un hilo de trabajo para
/// evitar bloquear el runtime asíncrono de Tauri.
#[tauri::command]
pub async fn printer_list_usb_printers() -> Result<Vec<PrinterInfo>, String> {
    tauri::async_runtime::spawn_blocking(usb::list_usb_printers)
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| e.to_string())
}

/// Comprueba la disponibilidad de una impresora USB.
///
/// Recibe la información de la impresora seleccionada y
/// solicita al PrinterManager verificar si está disponible.
///
/// Se utiliza spawn_blocking porque las operaciones USB
/// de libusb son bloqueantes.
#[tauri::command]
pub async fn printer_connect(
    manager: State<'_, Arc<PrinterManager>>,
    printer_info: PrinterInfo,
) -> Result<PrinterAvailability, String> {
    // Clonamos el Arc para transferir el manager al hilo de trabajo.
    let manager = Arc::clone(manager.inner());

    tauri::async_runtime::spawn_blocking(move || manager.connect(&printer_info))
        .await
        .map_err(|e| e.to_string())?
}

/// Desconecta o libera los recursos de la impresora.
///
/// Ejecuta la operación en un hilo de trabajo para
/// no bloquear el runtime de Tauri.
#[tauri::command]
pub async fn printer_disconnect(manager: State<'_, Arc<PrinterManager>>) -> Result<(), String> {
    let manager = Arc::clone(manager.inner());

    tauri::async_runtime::spawn_blocking(move || manager.disconnect())
        .await
        .map_err(|e| e.to_string())?
}

/// Obtiene el último estado conocido de la impresora.
///
/// Consulta el estado almacenado en PrinterManager.
/// No realiza una nueva búsqueda USB.
#[tauri::command]
pub fn printer_get_status(manager: State<'_, Arc<PrinterManager>>) -> Result<PrinterState, String> {
    manager.get_status()
}

/// Ejecuta un trabajo de impresión ESC/POS.
///
/// Recibe:
/// - printer_info: información de la impresora destino.
/// - commands: comandos de impresión (texto, imágenes, QR, cortes, etc.).
///
/// La construcción y el envío de los bytes se ejecutan
/// en un hilo de trabajo porque las operaciones USB son bloqueantes.
#[tauri::command]
pub async fn printer_job(
    manager: State<'_, Arc<PrinterManager>>,
    job_id: String,
    printer_info: PrinterInfo,
    commands: Vec<PrintCommand>,
) -> Result<(), String> {
    let manager = Arc::clone(manager.inner());

    tauri::async_runtime::spawn_blocking(move || {
        manager.printer_job(job_id, &printer_info, &commands)
    })
    .await
    .map_err(|e| e.to_string())?
}

// ============================================================
// BALANZA SERIAL
// ============================================================

/// Lista los puertos seriales disponibles.
///
/// Permite detectar balanzas conectadas mediante USB-Serial,
/// COM o puertos seriales del sistema operativo.
///
/// La enumeración se ejecuta en un hilo de trabajo.
#[tauri::command]
pub async fn scale_list_serial_ports() -> Result<Vec<SerialDevice>, String> {
    tauri::async_runtime::spawn_blocking(|| crate::scale::serial::list_serial_ports())
        .await
        .map_err(|e| e.to_string())?
}

/// Conecta la balanza utilizando el nombre de su puerto serial.
///
/// Ejemplo: COM3, /dev/ttyUSB0 o /dev/ttyACM0.
///
/// Recibe AppHandle para que ScaleManager pueda emitir
/// eventos de conexión y estado hacia React.
#[tauri::command]
pub async fn scale_connect(
    port_name: String,
    manager: State<'_, Arc<ScaleManager>>,
    app: AppHandle,
) -> Result<String, String> {
    let manager = Arc::clone(manager.inner());

    let outcome = tauri::async_runtime::spawn_blocking(move || {
        manager.connect(app, &port_name)
    })
    .await
    .map_err(|e| e.to_string())??;

    match outcome {
        ConnectOutcome::Connected => Ok("connected".into()),
        ConnectOutcome::AlreadyConnected => Ok("already_connected".into()),
    }
}

/// Desconecta la balanza serial.
///
/// Permite cerrar la conexión actual y emitir el evento
/// correspondiente para actualizar el estado en React.
#[tauri::command]
pub async fn scale_disconnect(
    app: AppHandle,
    manager: State<'_, Arc<ScaleManager>>,
) -> Result<(), String> {
    let manager = Arc::clone(manager.inner());

    tauri::async_runtime::spawn_blocking(move || manager.disconnect(app))
        .await
        .map_err(|e| e.to_string())?
}

/// Obtiene el último peso registrado por la balanza.
///
/// Devuelve Option<String> porque puede no existir todavía
/// una lectura disponible.
#[tauri::command]
pub fn scale_get_weight(
    manager: State<'_, Arc<ScaleManager>>,
) -> Result<Option<String>, String> {
    manager.get_weight()
}

/// Obtiene el estado actual de la balanza.
///
/// Permite consultar si está conectada, leyendo,
/// desconectada o presenta algún error.
#[tauri::command]
pub fn scale_get_status(
    manager: State<'_, Arc<ScaleManager>>,
) -> Result<crate::scale::models::ScaleState, String> {
    manager.get_status()
}

#[tauri::command]
pub fn scale_get_connection_info(
    manager: State<'_, Arc<ScaleManager>>,
) -> Result<ScaleConnectionInfo, String> {
    manager.get_connection_info()
}
