import { invoke } from "@tauri-apps/api/core";

export interface SerialDevice {
    portName: string;
    deviceType: string;
    manufacturer: string | null;
    product: string | null;
    vendorId: number | null;
    productId: number | null;
}

export type ConnectionStatus =
    | "connecting"
    | "connected"
    | "reading"
    | "disconnected"
    | "noSignal"
    | { error: string };

export interface ScaleState {
    weight: string | null;
    status: ConnectionStatus;
    portName: string | null;
}

export interface ScaleConnectionInfo {
    workerRunning: boolean,
    portName: string | null,
    status: ConnectionStatus,
}

interface FormattedWeight {
    value: string;
    unit: "g" | "kg";
}

export const formatWeight = (weight: string | null): FormattedWeight => {
    const value = Number(weight ?? 0);

    if (value < 1) {
        return {
            value: (value * 1000).toFixed(0),
            unit: "g",
        };
    }

    return {
        value: value.toFixed(3),
        unit: "kg",
    };
};

export class ScalePlugin {

    static async listPorts(): Promise<SerialDevice[]> {
        return await invoke<SerialDevice[]>("scale_list_serial_ports")
    }

    static async connect(portName: string): Promise<string> {
        return await invoke<string>("scale_connect", { portName })
    }

    static async getWeight(): Promise<string | null> {
        return await invoke<string | null>("scale_get_weight")
    }

    static async disconnect(): Promise<void> {
        return await invoke<void>("scale_disconnect")
    }

    static async getStatus(): Promise<ScaleState> {
        return await invoke<ScaleState>("scale_get_status")
    }

    static async getConnectionInfo(): Promise<ScaleConnectionInfo> {
        return await invoke<ScaleConnectionInfo>("scale_get_connection_info")
    }
};