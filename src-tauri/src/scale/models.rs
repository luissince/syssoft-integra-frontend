use serde::Serialize;
use std::time::Instant;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SerialDevice {
    pub port_name: String,
    pub device_type: String,
    pub manufacturer: Option<String>,
    pub product: Option<String>,
    pub vendor_id: Option<u16>,
    pub product_id: Option<u16>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum ConnectionStatus {
    Disconnected,
    Connecting,
    Connected,
    Reading,
    NoSignal,
    Error(String),
}

#[derive(Debug, Clone, Serialize)]
pub struct ScaleState {
    pub weight: Option<String>,
    pub status: ConnectionStatus,

    // Instant no implementa Serialize.
    #[serde(skip)]
    pub last_received: Option<Instant>,

    pub port_name: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScaleConnectionInfo {
    pub worker_running: bool,
    pub port_name: Option<String>,
    pub status: ConnectionStatus,
}