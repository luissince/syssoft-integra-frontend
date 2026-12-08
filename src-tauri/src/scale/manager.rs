use std::io::{self, Read};
use std::sync::{
    Arc, Mutex,
    atomic::{AtomicBool, Ordering},
};
use std::thread::{self, JoinHandle};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};

use crate::models::ConnectOutcome;
use crate::scale::events::{SCALE_STATUS, SCALE_WEIGHT};
use crate::scale::models::{ConnectionStatus, ScaleConnectionInfo, ScaleState};

type SharedState = Arc<Mutex<ScaleState>>;

struct ReaderWorker {
    port_name: String,
    running: Arc<AtomicBool>,
    handle: JoinHandle<()>,
}

struct ManagerInner {
    worker: Option<ReaderWorker>,
}

pub struct ScaleManager {
    state: SharedState,
    inner: Mutex<ManagerInner>,
}

impl Default for ScaleState {
    fn default() -> Self {
        Self {
            weight: None,
            status: ConnectionStatus::Disconnected,
            last_received: None,
            port_name: None,
        }
    }
}

impl ScaleManager {
    pub fn new() -> Self {
        Self {
            state: Arc::new(Mutex::new(ScaleState::default())),
            inner: Mutex::new(ManagerInner { worker: None }),
        }
    }

    // ========== CONNECT ==========

    pub fn connect(&self, app: AppHandle, port_name: &str) -> Result<ConnectOutcome, String> {
        let mut inner = self.inner.lock().map_err(|e| e.to_string())?;

        // Comprobar si ya existe un hilo lector.
        if let Some(worker) = &inner.worker {
            if !worker.handle.is_finished() {
                if worker.port_name == port_name {
                    return Ok(ConnectOutcome::AlreadyConnected);
                }

                return Err(format!(
                    "Ya existe una conexión activa en {}",
                    worker.port_name
                ));
            }
        }

        // Limpiar hilo anterior si terminó.
        if let Some(worker) = inner.worker.take() {
            worker.running.store(false, Ordering::Relaxed);

            worker
                .handle
                .join()
                .map_err(|_| "Error finalizando hilo anterior".to_string())?;
        }

        // Inicializar estado.
        set_connecting(&self.state, port_name)?;

        // Crear señal de ejecución.
        let running = Arc::new(AtomicBool::new(true));

        // Iniciar hilo lector.
        let handle = start_reader(
            app,
            port_name.to_string(),
            Arc::clone(&self.state),
            Arc::clone(&running),
        );

        // Guardar hilo.
        inner.worker = Some(ReaderWorker {
            port_name: port_name.to_string(),
            running,
            handle,
        });

        Ok(ConnectOutcome::Connected)
    }

    // ========== DISCONNECT ==========

    pub fn disconnect(&self, app: AppHandle) -> Result<(), String> {
        let mut inner = self.inner.lock().map_err(|e| e.to_string())?;

        // 1. Detener el hilo lector.
        if let Some(worker) = inner.worker.take() {
            worker.running.store(false, Ordering::Relaxed);

            // 2. Esperar a que termine el hilo.
            worker
                .handle
                .join()
                .map_err(|_| "Error finalizando hilo lector".to_string())?;
        }

        // 3. Restablecer el peso.
        update_weight(&app, &self.state, None);

        // 4. Actualizar estado.
        update_status(&app, &self.state, ConnectionStatus::Disconnected);

        println!("[BALANZA] Desconectada");

        Ok(())
    }

    // ========== GET WEIGHT ==========

    pub fn get_weight(&self) -> Result<Option<String>, String> {
        let state = self.state.lock().map_err(|e| e.to_string())?;

        Ok(state.weight.clone())
    }

    // ========== GET STATUS ==========

    pub fn get_status(&self) -> Result<ScaleState, String> {
        let state = self.state.lock().map_err(|e| e.to_string())?;

        Ok(state.clone())
    }

    // ========== GET STATUS INFO ==========

    pub fn get_connection_info(&self) -> Result<ScaleConnectionInfo, String> {
        let inner = self.inner.lock().map_err(|e| e.to_string())?;
        let state = self.state.lock().map_err(|e| e.to_string())?;

        Ok(ScaleConnectionInfo {
            worker_running: inner
                .worker
                .as_ref()
                .map(|worker| !worker.handle.is_finished())
                .unwrap_or(false),

            port_name: inner.worker.as_ref().map(|worker| worker.port_name.clone()),

            status: state.status.clone(),
        })
    }
}

// ========== UPDATE CONNECTING ==========

fn set_connecting(state: &SharedState, port_name: &str) -> Result<(), String> {
    let mut current = state.lock().map_err(|e| e.to_string())?;
    current.status = ConnectionStatus::Connecting;
    current.port_name = Some(port_name.to_string());

    Ok(())
}

// ========== UPDATE STATUS ==========

fn update_status(app: &AppHandle, state: &SharedState, status: ConnectionStatus) {
    if let Ok(mut current) = state.lock() {
        if current.status != status {
            println!("[BALANZA] Estado: {:?}", status);
        }

        current.status = status.clone();
    }

    let _ = app.emit(SCALE_STATUS, status);
}

// ========== UPDATE WEIGHT ==========

fn update_weight(app: &AppHandle, state: &SharedState, weight: Option<String>) {
    if let Ok(mut current) = state.lock() {
        current.weight = weight.clone();

        if weight.is_some() {
            current.last_received = Some(Instant::now());
        } else {
            current.last_received = None;
        }
    }

    let _ = app.emit(SCALE_WEIGHT, weight.clone());

    if weight.is_some() {
        update_status(app, state, ConnectionStatus::Reading);
    }
}

// ========== READER THREAD ==========

fn start_reader(
    app: AppHandle,
    port_name: String,
    state: SharedState,
    running: Arc<AtomicBool>,
) -> JoinHandle<()> {
    thread::spawn(move || {
        let mut buffer = [0u8; 256];
        let mut pending = Vec::<u8>::new();

        println!("[BALANZA] Servicio iniciado");

        // Este while administra las reconexiones.
        while running.load(Ordering::Relaxed) {
            update_status(&app, &state, ConnectionStatus::Connecting);

            println!("[BALANZA] Intentando conectar...");

            // Intentar abrir el puerto.
            let mut port = match serialport::new(&port_name, 9600)
                .timeout(Duration::from_millis(100))
                .open()
            {
                Ok(port) => {
                    println!("[BALANZA] Puerto abierto correctamente");

                    pending.clear();

                    update_weight(&app, &state, None);

                    update_status(&app, &state, ConnectionStatus::Connected);

                    port
                }

                Err(e) => {
                    println!("[BALANZA] No se pudo abrir el puerto: {e}");

                    update_status(&app, &state, ConnectionStatus::Disconnected);

                    wait_before_retry(&running);
                    continue;
                }
            };

            let mut disconnected = false;

            // Este while lee continuamente desde la balanza.
            while running.load(Ordering::Relaxed) {
                match port.read(&mut buffer) {
                    Ok(size) => {
                        pending.extend_from_slice(&buffer[..size]);

                        // Buscar líneas completas.
                        while let Some(position) = pending.iter().position(|&b| b == b'\n') {
                            let mut frame: Vec<u8> = pending.drain(..=position).collect();

                            while matches!(frame.last(), Some(b'\r' | b'\n')) {
                                frame.pop();
                            }

                            let value = String::from_utf8_lossy(&frame).trim().to_string();

                            if !value.is_empty() {
                                update_weight(&app, &state, Some(value));
                            }
                        }
                    }

                    Err(ref e)
                        if e.kind() == io::ErrorKind::TimedOut
                            || e.kind() == io::ErrorKind::WouldBlock => {}

                    Err(e) => {
                        println!("[BALANZA] Error de lectura: {e}");

                        update_status(&app, &state, ConnectionStatus::Error(e.to_string()));

                        disconnected = true;
                        break;
                    }
                }

                // Detectar pérdida de comunicación.
                let mut no_signal = false;

                if let Ok(current) = state.lock() {
                    if let Some(last) = current.last_received {
                        if last.elapsed() > Duration::from_secs(3) {
                            no_signal = true;
                        }
                    }
                }

                if no_signal {
                    update_weight(&app, &state, None);

                    update_status(&app, &state, ConnectionStatus::NoSignal);

                    println!("[BALANZA] Sin señal");

                    disconnected = true;
                    break;
                }
            }

            // Liberar puerto antes de reconectar.
            drop(port);

            if disconnected {
                // update_status(&state, ConnectionStatus::Disconnected);
                if running.load(Ordering::Relaxed) {
                    println!("[BALANZA] Reintentando en 1 segundo...");
                    wait_before_retry(&running);
                }
            }
        }

        println!("[BALANZA] Servicio finalizado");
    })
}

// ========== RETRY DELAY ==========

fn wait_before_retry(running: &AtomicBool) {
    // Esperar un segundo, permitiendo detener el hilo
    // sin tener que esperar el segundo completo.
    for _ in 0..10 {
        if !running.load(Ordering::Relaxed) {
            break;
        }

        thread::sleep(Duration::from_millis(100));
    }
}
