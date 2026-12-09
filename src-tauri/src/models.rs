use serde::Serialize;

pub enum ConnectOutcome {
    Connected,
    AlreadyConnected,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum PrinterAvailability {
    Available,
    // Unavailable,
}
