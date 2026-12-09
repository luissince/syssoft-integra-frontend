use serde::Deserialize;
use serde::Serialize;
use serde_json::Value;


#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum DitherAlgorithm {
    Threshold,
    FloydSteinberg,
    Atkinson,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrinterInfo {
    pub name: String,
    pub manufacturer: String,
    pub vendor_id: u16,
    pub product_id: u16,
    pub bus: u8,
    pub address: u8,
    pub interface: u8,
    pub endpoint_out: Option<u8>,
}

#[derive(Debug, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum PrintCommand {
    Align {
        value: Alignment,
    },
    Bold {
        value: bool,
    },
    TextSize {
        width: u8,
        height: u8,
    },
    TextSizeNormal,
    Text {
        value: String,
    },
    Newline,
    Feed {
        lines: u8,
    },
    Underline {
        value: bool,
    },
    Cut {},
    CutFull {},
    CutWithFeed {
        lines: u8,
    },
    OpenDrawer {
        drawer: u8,
    },
    Image {
        bytes: Vec<u8>,
        #[serde(rename = "printerWidth")]
        printer_width: u32,
        algorithm: DitherAlgorithm,
        threshold: Option<u8>,
    },

    QrCodeModel {},
    QrCodeSize {
        size: u8,
    },
    QrCodeErrorCorrection {
        level: u8,
    },
    QrCodeStore {
        #[serde(rename = "qrData")]
        qr_data: String,
    },
    QrCodePrint {},
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Alignment {
    Left,
    Center,
    Right,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum PrinterStatus {
    // Queued,
    // Connecting,
    // Connected,
    Printing,
    // Pending,
    Completed,
    // Reconnecting,
    Disconnected,
    Error,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PrinterState {
    pub status: PrinterStatus,
    pub printer: Option<PrinterInfo>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PrinterEvent {
    pub status: PrinterStatus,
    pub payload: Value,
}
