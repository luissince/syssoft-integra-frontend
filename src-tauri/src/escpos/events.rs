use tauri::{AppHandle, Emitter};

use crate::escpos::models::{PrinterEvent, PrinterStatus};
use serde_json::Value;

pub const PRINTER_JOB_STATUS: &str = "printer-job-status";

pub fn emit_printer_job_status(app: &AppHandle, status: PrinterStatus, payload: Value) {
    if let Err(e) = app.emit(PRINTER_JOB_STATUS, PrinterEvent { status, payload }) {
        println!("[IMPRESORA] Error emitiendo estado del trabajo: {e}");
    }
}
