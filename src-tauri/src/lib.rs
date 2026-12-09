use std::sync::Arc;

use tauri::Manager;

use crate::escpos::manager::PrinterManager;
use crate::scale::manager::ScaleManager;

mod commands;
mod escpos;
mod models;
mod scale;
mod utils;
mod database;

use crate::database::{connection::establish_connection, state::AppState};
use crate::database::migrations::run_migrations;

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

            database::commands::sqlite_get_all,
            database::commands::sqlite_get_by_id,
            database::commands::sqlite_get_first,
            database::commands::sqlite_insert,
            database::commands::sqlite_upsert,
            database::commands::sqlite_update,
            database::commands::sqlite_delete,
            database::commands::sqlite_clear,
            database::commands::sqlite_bulk_insert,
            database::commands::sqlite_execute_raw,
        ])
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            let app_dir = app.path().app_data_dir()?;

            let db_path = app_dir.join("mi_punto_pos.db"); 

            println!("db_path: {:?}", db_path);

            // 1. Abrir o crear SQLite
            let conn = establish_connection(&db_path).map_err(std::io::Error::other)?;

            // 2. Verificar y ejecutar migraciones
            run_migrations(&conn).map_err(std::io::Error::other)?;

            // 3. Compartir conexión con los comandos
            app.manage(AppState {
                db: std::sync::Mutex::new(conn),
            });

            let printer = app.state::<Arc<PrinterManager>>();

            printer.start_worker(app.handle().clone())?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
