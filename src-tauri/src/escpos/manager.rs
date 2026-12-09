use rusb::{Context, UsbContext};
use std::sync::mpsc::{self, Sender};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};
use tauri::AppHandle;

use crate::{
    escpos::{
        commands,
        events::emit_printer_job_status,
        models::{Alignment, PrintCommand, PrinterInfo, PrinterState, PrinterStatus},
        printer::send_to_printer,
    },
    models::PrinterAvailability,
};

type SharedState = Arc<Mutex<PrinterState>>;

pub struct PrintTask {
    pub job_id: String,
    pub printer_info: PrinterInfo,
    pub data: Vec<u8>,
}

pub struct ManagerInner {
    queue_tx: Option<Sender<PrintTask>>,
    worker: Option<JoinHandle<()>>,
}
pub struct PrinterManager {
    state: SharedState,
    inner: Mutex<ManagerInner>,
}

impl Default for PrinterState {
    fn default() -> Self {
        Self {
            status: PrinterStatus::Disconnected,
            printer: None,
        }
    }
}

impl PrinterManager {
    // Crear el administrador
    pub fn new() -> Self {
        Self {
            state: Arc::new(Mutex::new(PrinterState::default())),
            inner: Mutex::new(ManagerInner {
                queue_tx: None,
                worker: None,
            }),
        }
    }

    // Abrir conexión
    pub fn connect(
        &self,
        printer_info: &PrinterInfo,
    ) -> Result<PrinterAvailability, String> {
        println!("[IMPRESORA] ====================================");
        println!("[IMPRESORA] Solicitud de conexión");

        // Creamos un contexto de libusb.
        //
        // Este contexto permite enumerar dispositivos USB,
        // abrirlos y realizar operaciones sobre ellos.
        let context = Context::new().map_err(|e| format!("Error creando contexto USB: {e}"))?;

        // Obtenemos la lista de dispositivos USB disponibles.
        let devices = context
            .devices()
            .map_err(|e| format!("Error listando USB: {e}"))?;

        // Buscamos el dispositivo utilizando su BUS y ADDRESS.
        //
        // Estos valores identifican la ubicación actual
        // del dispositivo en el sistema USB.
        let Some(_device) = devices.iter().find(|device| {
            device.bus_number() == printer_info.bus && device.address() == printer_info.address
        }) else {
            return Err("Impresora no encontrada".to_string());
        };

        println!("[IMPRESORA] Conectada");
        println!("[IMPRESORA] ====================================");

        Ok(PrinterAvailability::Available)

        // // =====================================================
        // // 1. BLOQUEAR EL ADMINISTRADOR
        // // =====================================================

        // // Obtenemos acceso exclusivo al administrador.
        // //
        // // inner contiene:
        // // - connection: conexión USB abierta.
        // // - monitor: hilo encargado de vigilar la impresora.
        // //
        // // El Mutex evita que dos operaciones modifiquen
        // // simultáneamente la conexión USB.
        // let mut inner = self.inner.lock().map_err(|e| e.to_string())?;

        // =====================================================
        // 2. COMPROBAR SI YA EXISTE UNA CONEXIÓN
        // =====================================================

        // // Si existe una conexión USB, no necesitamos abrir otra.
        // if inner.connection.is_some() {
        //     // Consultamos la información de la impresora actualmente
        //     // registrada en nuestro estado compartido.
        //     let state = self.state.lock().map_err(|e| e.to_string())?;

        //     // Obtenemos los datos de la impresora conectada.
        //     //
        //     // Si existe una conexión USB pero no tenemos sus datos,
        //     // significa que nuestro estado interno es inconsistente.
        //     let current = state.printer.as_ref().ok_or_else(|| {
        //         "Existe una conexión USB, pero no hay información de la impresora".to_string()
        //     })?;

        //     // Comparamos la impresora solicitada con la que ya está abierta.
        //     //
        //     // Si coinciden, no volvemos a abrir el dispositivo.
        //     if current.bus == printer_info.bus && current.address == printer_info.address {
        //         return Ok(ConnectOutcome::AlreadyConnected);
        //     }

        //     // Ya existe otra impresora abierta.
        //     // No permitimos reemplazarla accidentalmente.
        //     return Err(format!(
        //         "Ya existe otra impresora conectada: {}",
        //         current.name
        //     ));
        // }

        // // =====================================================
        // // 3. CREAR EL CONTEXTO USB
        // // =====================================================

        // // Creamos un contexto de libusb.
        // //
        // // Este contexto permite enumerar dispositivos USB,
        // // abrirlos y realizar operaciones sobre ellos.
        // let context = Context::new().map_err(|e| format!("Error creando contexto USB: {e}"))?;

        // // =====================================================
        // // 4. BUSCAR LA IMPRESORA
        // // =====================================================

        // // Obtenemos la lista de dispositivos USB disponibles.
        // let devices = context
        //     .devices()
        //     .map_err(|e| format!("Error listando USB: {e}"))?;

        // // Buscamos el dispositivo utilizando su BUS y ADDRESS.
        // //
        // // Estos valores identifican la ubicación actual
        // // del dispositivo en el sistema USB.
        // let device = devices
        //     .iter()
        //     .find(|device| {
        //         device.bus_number() == printer_info.bus && device.address() == printer_info.address
        //     })
        //     .ok_or_else(|| "Impresora no encontrada".to_string())?;

        // // =====================================================
        // // 5. ABRIR EL DISPOSITIVO USB
        // // =====================================================

        // // Abrimos una conexión con la impresora.
        // //
        // // DeviceHandle representa nuestra conexión abierta.
        // // Lo conservaremos para reutilizarlo en los trabajos
        // // de impresión posteriores.
        // let handle = device
        //     .open()
        //     .map_err(|e| format!("Error abriendo USB: {e}"))?;

        // // =====================================================
        // // 6. RECLAMAR LA INTERFAZ USB
        // // =====================================================

        // // Solicitamos el control de la interfaz USB que utiliza
        // // nuestra impresora para recibir los datos ESC/POS.
        // //
        // // Sin reclamar la interfaz, normalmente no podremos
        // // comunicarnos mediante sus endpoints.
        // handle
        //     .claim_interface(printer_info.interface)
        //     .map_err(|e| {
        //         println!("[IMPRESORA] ERROR reclamando interfaz: {e}");
        //         format!("Error reclamando interfaz: {e}")
        //     })?;

        // // =====================================================
        // // 7. GUARDAR LA CONEXIÓN
        // // =====================================================

        // // Guardamos el contexto y el handle dentro del administrador.
        // //
        // // Desde este momento, printer_job() podrá reutilizar
        // // esta conexión sin tener que abrir USB en cada impresión.
        // inner.connection = Some(PrinterConnection { context, handle });

        // // Liberamos el Mutex de inner.
        // //
        // // Es importante porque después vamos a bloquear state.
        // // Evitamos mantener bloqueados ambos mutex innecesariamente.
        // drop(inner);

        // // =====================================================
        // // 8. ACTUALIZAR EL ESTADO DE LA IMPRESORA
        // // =====================================================

        // // Obtenemos acceso exclusivo al estado compartido.
        // let mut state = self.state.lock().map_err(|e| {
        //     println!("[IMPRESORA] ERROR bloqueando estado: {e}");
        //     e.to_string()
        // })?;

        // // Indicamos que la impresora está conectada.
        // state.status = PrinterStatus::Connected;

        // // Guardamos la información de la impresora.
        // //
        // // Conservamos estos datos para consultar su identidad
        // // y utilizarlos posteriormente en una reconexión.
        // state.printer = Some(printer_info.clone());

        // // Creamos una copia del estado actualizado.
        // //
        // // La necesitamos porque vamos a liberar el Mutex antes
        // // de enviar el evento al frontend.
        // let updated_state = state.clone();

        // // Liberamos el bloqueo del estado.
        // drop(state);

        // // =====================================================
        // // 9. NOTIFICAR AL FRONTEND
        // // =====================================================

        // // Emitimos un evento de Tauri.
        // //
        // // React puede escuchar "printer-status" y actualizar
        // // el indicador visual de conexión.
        // //
        // // Si falla la notificación, la conexión USB sigue abierta.
        // if let Err(e) = app.emit("printer-status", updated_state) {
        //     println!("[IMPRESORA] Error emitiendo estado: {e}");
        // }

        // // =====================================================
        // // 10. INICIAR EL MONITOR USB
        // // =====================================================

        // // Iniciamos un hilo independiente que comprobará
        // // periódicamente si la impresora sigue presente.
        // //
        // // app.clone(): permite emitir eventos desde el hilo.
        // // printer_info.clone(): permite identificar el dispositivo.
        // self.start_monitor(app.clone(), printer_info.clone())?;

        // println!("[IMPRESORA] Conectada");
        // println!("[IMPRESORA] ====================================");

        // // Informamos que la conexión se realizó correctamente.
        // Ok(ConnectOutcome::Connected)
    }

    //  Consultar el estado actual
    pub fn get_status(&self) -> Result<PrinterState, String> {
        let state = self.state.lock().map_err(|e| e.to_string())?;

        Ok(state.clone())
    }

    // Mandar comando a imprimir
    pub fn printer_job(
        &self,
        job_id: String,
        printer_info: &PrinterInfo,
        commands: &Vec<PrintCommand>,
    ) -> Result<(), String> {
        let mut data = Vec::new();

        data.extend_from_slice(&commands::initialize());

        for command in commands {
            match command {
                PrintCommand::Align { value } => {
                    let bytes = match value {
                        Alignment::Left => &commands::align_left(),
                        Alignment::Center => &commands::align_center(),
                        Alignment::Right => &commands::align_right(),
                    };

                    data.extend_from_slice(&bytes);
                }

                PrintCommand::Bold { value } => {
                    data.extend_from_slice(&commands::bold(*value));
                }

                PrintCommand::TextSize { width, height } => {
                    data.extend_from_slice(&commands::text_size(*width, *height));
                }

                PrintCommand::TextSizeNormal => {
                    data.extend_from_slice(&commands::text_size_normal());
                }

                PrintCommand::Text { value } => {
                    data.extend_from_slice(&commands::text(value));
                }

                PrintCommand::Newline => {
                    data.extend_from_slice(&commands::newline());
                }

                PrintCommand::Feed { lines } => {
                    data.extend_from_slice(&commands::feed(*lines));
                }

                PrintCommand::Underline { value } => {
                    data.extend_from_slice(&commands::underline(*value));
                }

                PrintCommand::Cut {} => {
                    data.extend_from_slice(&commands::cut());
                }
                PrintCommand::CutFull {} => {
                    data.extend_from_slice(&commands::cut_full());
                }

                PrintCommand::CutWithFeed { lines } => {
                    data.extend_from_slice(&commands::cut_with_feed(*lines));
                }

                PrintCommand::OpenDrawer { drawer } => {
                    let bytes = match drawer {
                        1 => &commands::open_drawer_1(),
                        2 => &commands::open_drawer_2(),
                        _ => unreachable!(),
                    };

                    data.extend_from_slice(&bytes);
                }

                PrintCommand::Image {
                    bytes,
                    printer_width,
                    algorithm,
                    threshold,
                } => {
                    let image_data = &commands::image_escpos(
                        bytes.clone(),
                        *printer_width,
                        *algorithm,
                        *threshold, // Threshold por defecto: 128
                    )?;

                    data.extend_from_slice(&image_data);
                }

                PrintCommand::QrCodeModel {} => {
                    let bytes = commands::qr_code_model();

                    data.extend_from_slice(&bytes);
                }

                PrintCommand::QrCodeSize { size } => {
                    let bytes = commands::qr_code_size(*size);

                    data.extend_from_slice(&bytes);
                }

                PrintCommand::QrCodeErrorCorrection { level } => {
                    let bytes = commands::qr_code_error_correction(*level);

                    data.extend_from_slice(&bytes);
                }

                PrintCommand::QrCodeStore { qr_data } => {
                    let bytes = commands::qr_code_store(qr_data);

                    data.extend_from_slice(&bytes);
                }

                PrintCommand::QrCodePrint {} => {
                    let bytes = commands::qr_code_print();

                    data.extend_from_slice(&bytes);
                }
            }
        }

        let task = PrintTask {
            job_id: job_id.clone(),
            printer_info: printer_info.clone(),
            data,
        };

        let inner = self.inner.lock().map_err(|e| e.to_string())?;

        let sender = inner
            .queue_tx
            .as_ref()
            .ok_or("El worker de impresión no está iniciado")?;

        // emit_printer_job_status(
        //     &app,
        //     PrinterStatus::Queued,
        //     serde_json::json!({
        //         "jobId": job_id,
        //         "message": "Imprimiendo..."
        //     }),
        // );

        sender
            .send(task)
            .map_err(|e| format!("Error agregando impresión a la cola: {e}"))?;

        // send_to_printer( &printer_info, &data)?;

        return Ok(());

        // // Enviar todos los bytes a la impresora
        // // Utilizar la conexión USB existente.
        // let inner = self.inner.lock().map_err(|e| e.to_string())?;

        // let connection = inner
        //     .connection
        //     .as_ref()
        //     .ok_or("La impresora no está conectada")?;

        // // Verificar que sea la misma impresora conectada.
        // let state = self.state.lock().map_err(|e| e.to_string())?;

        // let current = state
        //     .printer
        //     .as_ref()
        //     .ok_or("No existe información de la impresora conectada")?
        //     .clone();

        // // Verificar que sea la misma impresora.
        // if current.bus != printer_info.bus || current.address != printer_info.address {
        //     return Err("La impresora solicitada no coincide con la conexión activa".into());
        // }

        // // Ahora podemos liberar el bloqueo porque current es un objeto independiente.
        // drop(state);

        // // Reutilizar el handle USB existente.
        // send_to_printer(&connection.handle, &current, &data)?;

        // return Ok("Ok".into());
    }

    // Cerrar conexión
    pub fn disconnect(&self) -> Result<(), String> {
        Ok(())
        // println!("[IMPRESORA] ====================================");
        // println!("[IMPRESORA] Solicitud de desconexión");

        // let mut inner = self.inner.lock().map_err(|e| {
        //     println!("[IMPRESORA] ERROR bloqueando administrador: {e}");
        //     e.to_string()
        // })?;

        // // Detener primero el monitor.
        // if let Some(monitor) = inner.monitor.take() {
        //     println!("[IMPRESORA] Deteniendo monitor...");

        //     monitor.running.store(false, Ordering::Release);

        //     if monitor.handle.join().is_err() {
        //         println!("[IMPRESORA] El hilo del monitor terminó con error");
        //     }

        //     println!("[IMPRESORA] Monitor detenido correctamente");
        // }

        // println!("[IMPRESORA] Administrador bloqueado correctamente");

        // let Some(connection) = inner.connection.take() else {
        //     println!("[IMPRESORA] No existe ninguna conexión USB abierta");

        //     // Limpiar el estado por si quedó información anterior.
        //     let mut state = self.state.lock().map_err(|e| e.to_string())?;

        //     state.status = PrinterStatus::Disconnected;
        //     state.printer = None;

        //     println!("[IMPRESORA] ====================================");
        //     return Ok(());
        // };

        // println!("[IMPRESORA] Conexión USB encontrada");

        // let mut state = match self.state.lock() {
        //     Ok(state) => state,
        //     Err(e) => {
        //         println!("[IMPRESORA] ERROR bloqueando estado: {e}");

        //         // Restaurar conexión.
        //         inner.connection = Some(connection);

        //         return Err(e.to_string());
        //     }
        // };

        // let Some(printer) = state.printer.as_ref() else {
        //     println!("[IMPRESORA] ERROR: No existe información de la impresora");

        //     inner.connection = Some(connection);

        //     return Err("Existe una conexión USB, pero no hay información de la impresora".into());
        // };

        // println!(
        //     "[IMPRESORA] Impresora: {} | Bus: {} | Address: {} | Interface: {}",
        //     printer.name, printer.bus, printer.address, printer.interface
        // );

        // if let Err(e) = connection.handle.release_interface(printer.interface) {
        //     println!("[IMPRESORA] ERROR liberando interfaz USB: {e}");

        //     // Restaurar conexión para no perder el handle.
        //     inner.connection = Some(connection);

        //     return Err(format!("Error liberando interfaz USB: {e}"));
        // }

        // println!("[IMPRESORA] Interfaz USB liberada correctamente");

        // state.status = PrinterStatus::Disconnected;
        // state.printer = None;

        // println!("[IMPRESORA] Desconectada");
        // println!("[IMPRESORA] ====================================");

        // // connection se destruye aquí y DeviceHandle cierra el dispositivo.
        // Ok(())
    }

    pub fn start_worker(&self, app: AppHandle) -> Result<(), String> {
        let mut inner = self.inner.lock().map_err(|e| e.to_string())?;

        // Evitar iniciar dos workers.
        if inner.worker.is_some() {
            return Ok(());
        }

        let (tx, rx) = mpsc::channel::<PrintTask>();

        let worker = thread::spawn(move || {
            println!("[IMPRESORA] Worker iniciado");

            // Esperar trabajos hasta que se cierre el canal.
            while let Ok(job) = rx.recv() {
                println!("[IMPRESORA] Procesando: {}", job.job_id);

                emit_printer_job_status(
                    &app,
                    PrinterStatus::Printing,
                    serde_json::json!({
                        "jobId": job.job_id,
                        "message": "Imprimiendo..."
                    }),
                );

                match send_to_printer(&job.printer_info, &job.data) {
                    Ok(()) => {
                        emit_printer_job_status(
                            &app,
                            PrinterStatus::Completed,
                            serde_json::json!({
                                "jobId": job.job_id,
                                "message": "Se completo la impresión correctamente."
                            }),
                        );
                    }
                    Err(error) => {
                        emit_printer_job_status(
                            &app,
                            PrinterStatus::Error,
                            serde_json::json!({
                                "jobId": job.job_id,
                                "message": error
                            }),
                        );
                    }
                }
            }

            println!("[IMPRESORA] Worker finalizado");
        });

        inner.queue_tx = Some(tx);
        inner.worker = Some(worker);

        Ok(())
    }
}
