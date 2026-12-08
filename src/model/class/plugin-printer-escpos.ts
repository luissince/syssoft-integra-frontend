// src/model/ts/plugins/printer-escpos.ts
// import { registerPlugin } from '@capacitor/core';

import { invoke } from "@tauri-apps/api/core";

export type PaperSize = 'a4' | '80mm' | '58mm' | 'custom';

export type PrinterStatus =
  | "queued"
  | "connecting"
  | "connected"
  | "printing"
  | "completed"
  | "reconnecting"
  | "disconnected"
  | "error";

export interface PrinterJobEvent {
    status: PrinterStatus;
    payload: {
        jobId: string;
        message?: string;
    };
}

export interface PrinterState {
  status: PrinterStatus,
  printer: PrinterInfo | null,
}

export interface PrinterConfig {
  paperSize: PaperSize;
  paperWidthMm: number;
  paperHeightMm?: number;
  printableWidthMm: number;
  dpi: number;
}

export type PrinterAvailability =
  | "available"
  | "unavailable"

export const PrinterPresets = {
  A4: {
    paperSize: 'a4',
    paperWidthMm: 210,
    paperHeightMm: 297,
    printableWidthMm: 210,
    dpi: 300,
  },

  MM80: {
    paperSize: '80mm',
    paperWidthMm: 80,
    printableWidthMm: 72,
    dpi: 203
  },

  MM58: {
    paperSize: '58mm',
    paperWidthMm: 58,
    printableWidthMm: 48,
    dpi: 203
  },
} satisfies Record<'A4' | 'MM80' | 'MM58', PrinterConfig>;

export interface BluetoothDevice {
  name: string;
  address: string;
  type: string;
}

export interface PrinterInfo {
  name: string,
  manufacturer: string,
  vendorId: number,
  productId: number,
  bus: number,
  address: number,
  interface: number,
  endpointOut: number | null,
}

export interface Usb {
  devices: PrinterInfo[];
}

export interface Bluetooth {
  devices: BluetoothDevice[];
}

export interface PrintResult {
  id: number;
  success: boolean;
  message?: string;
  needsPermission?: boolean;
}

export type PrintCommand =
  | {
    type: 'align';
    value: 'left' | 'center' | 'right';
  }
  | {
    type: 'bold';
    value: boolean;
  }
  | {
    type: 'textSize';
    width: number;
    height: number;
  }
  | {
    type: 'textSizeNormal';
  }
  | {
    type: 'text';
    value: string;
  }
  | {
    type: 'newline';
  }
  | {
    type: 'feed';
    lines: number;
  }
  | {
    type: 'cut';
  }
  | {
    type: 'cutFull';
  }
  | {
    type: 'cutWithFeed';
    lines: number;
  }
  | {
    type: 'openDrawer';
    drawer: 1 | 2;
  }
  | {
    type: 'underline';
    value: boolean;
  }
  | {
    type: "image";
    bytes: number[];
    printerWidth: number;
    algorithm: "threshold" | "floydSteinberg" | "atkinson";
    threshold?: 80 | 100 | 128 | 150 | 180 | 200;
  }

  | {
    type: 'qrCodeModel';
  }
  | {
    type: 'qrCodeSize';
    size: number;
  }
  | {
    type: 'qrCodeErrorCorrection';
    level: number;
  }
  | {
    type: 'qrCodeStore';
    qrData: string;
  }
  | {
    type: 'qrCodePrint';
  }
  ;

export class PrinterCommands {
  // ========== ALINEACIÓN ==========

  static left(): PrintCommand {
    return { type: 'align', value: 'left' };
  }

  static center(): PrintCommand {
    return { type: 'align', value: 'center' };
  }

  static right(): PrintCommand {
    return { type: 'align', value: 'right' };
  }

  // ========== TEXTO ==========

  static text(value: string): PrintCommand {
    return { type: 'text', value };
  }

  static newline(): PrintCommand {
    return { type: 'newline' };
  }

  static bold(value: boolean = true): PrintCommand {
    return { type: 'bold', value };
  }

  static underline(value: boolean = true): PrintCommand {
    return { type: 'underline', value };
  }

  // ========== TAMAÑO ==========

  static textSize(width: number, height: number): PrintCommand {
    return { type: 'textSize', width, height };
  }

  static textSizeNormal(): PrintCommand {
    return { type: 'textSizeNormal' };
  }

  // ========== PAPEL ==========

  static feed(lines: number = 1): PrintCommand {
    return { type: 'feed', lines };
  }

  static cut(): PrintCommand {
    return { type: 'cut' };
  }

  static cutFull(): PrintCommand {
    return { type: 'cutFull' };
  }

  static cutWithFeed(lines: number): PrintCommand {
    return { type: 'cutWithFeed', lines };
  }

  // ========== CAJÓN DE DINERO ==========

  static openDrawer(drawer: 1 | 2 = 1): PrintCommand {
    return { type: 'openDrawer', drawer };
  }

  // ========== IMAGEN ==========

  static image(bytes: number[], printerWidth: number, algorithm: "threshold" | "floydSteinberg" | "atkinson", threshold?: 80 | 100 | 128 | 150 | 180 | 200): PrintCommand {
    return { type: 'image', bytes, printerWidth, algorithm, threshold };
  }

  // ========== QR ==========

  static qrCodeModel(): PrintCommand {
    return { type: 'qrCodeModel' };
  }

  static qrCodeSize(size: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 = 1): PrintCommand {
    return { type: 'qrCodeSize', size };
  }

  static qrCodeErrorCorrection(level: 48 | 49 | 50 | 51 = 48): PrintCommand {
    return { type: 'qrCodeErrorCorrection', level };
  }

  static qrCodeStore(qrData: string): PrintCommand {
    return { type: 'qrCodeStore', qrData };
  }

  static qrCodePrint(): PrintCommand {
    return { type: 'qrCodePrint' };
  }
}

class PrinterPlugin {

  static async listPrinters(): Promise<PrinterInfo[]> {
    return await invoke<PrinterInfo[]>('printer_list_usb_printers');
  }

  static async connect(printerInfo: PrinterInfo): Promise<PrinterAvailability> {
    return invoke<PrinterAvailability>("printer_connect", { printerInfo });
  }

  static async getStatus(): Promise<PrinterState> {
    return await invoke<PrinterState>('printer_get_status');
  }

  static async disconnect(): Promise<void> {
    return invoke<void>("printer_disconnect");
  }
  static async printJob(jobId: string, printerInfo: PrinterInfo, commands: PrintCommand[]): Promise<void> {
    await invoke('printer_job', {
      jobId,
      printerInfo,
      commands,
    });
  }
}

export default PrinterPlugin;
