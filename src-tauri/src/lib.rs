use std::sync::Arc;

use tauri::Manager;

use crate::escpos::manager::PrinterManager;
use crate::scale::manager::ScaleManager;

mod commands;
mod escpos;
mod models;
mod scale;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(Arc::new(PrinterManager::new()))
        .manage(Arc::new(ScaleManager::new()))
        // Registrar commands
        .invoke_handler(tauri::generate_handler![
            commands::printer_list_usb_printers,
            commands::printer_connect,
            commands::printer_disconnect,
            commands::printer_get_status,
            commands::printer_job,
            commands::scale_list_serial_ports,
            commands::scale_connect,
            commands::scale_disconnect,
            commands::scale_get_weight,
            commands::scale_get_status,
            commands::scale_get_connection_info,
        ])
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            let printer = app.state::<Arc<PrinterManager>>();

            printer.start_worker(app.handle().clone())?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
