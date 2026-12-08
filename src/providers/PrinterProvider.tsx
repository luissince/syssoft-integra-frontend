
import { isTauri } from "@tauri-apps/api/core";
import {
    createContext,
    useEffect,
    useState,
    ReactNode,
} from "react";

import { listen } from "@tauri-apps/api/event";

import {
    PrinterConfig,
    PrinterInfo,
    PrinterJobEvent,
} from "@/model/class/plugin-printer-escpos";

import { useAppDispatch } from "@/redux/hooks";
import { updatePrinterJob } from "@/redux/printer.slice";

import { getDispositivoByTipo } from "@/network/rest/api-client";
import { TIPO_DISPOSITIVO_IMPRESORA } from "@/model/types/tipo-dispositivo";

interface PrinterContextType {
    printerJobStatus: PrinterJobEvent | null;
    printerInfo: PrinterInfo | null;
    printerConfig: PrinterConfig | null;
    updatePrinterConfiguration: (
        printerInfo: PrinterInfo,
        printerConfig: PrinterConfig
    ) => void;
}

export const PrinterContext =
    createContext<PrinterContextType | null>(null);

interface PrinterProviderProps {
    children: ReactNode;
}

interface PrinterSavedConfig {
    printerInfo: PrinterInfo;
    printerConfig: PrinterConfig;
}

export const PrinterProvider = ({
    children,
}: PrinterProviderProps) => {
    const dispatch = useAppDispatch();

    const [printer, setPrinter] = useState<PrinterSavedConfig | null>(null);

    const [printerJobStatus, setPrinterJobStatus] =
        useState<PrinterJobEvent | null>(null);

    useEffect(() => {
        if (!isTauri()) return;

        let cancelled = false;
        let unlistenJobStatus: (() => void) | undefined;

        const initialize = async () => {

            // 1. Escuchar eventos de impresión.
            const unlisten = await listen<PrinterJobEvent>(
                "printer-job-status",
                (event) => {
                    const { status, payload } = event.payload;

                    setPrinterJobStatus(event.payload);

                    dispatch(updatePrinterJob({
                        id: payload.jobId,
                        status,
                        message: payload.message ?? "Error de impresión",
                    }));
                }
            );

            if (cancelled) {
                unlisten();
                return;
            }

            unlistenJobStatus = unlisten;

            // 2. Consultar configuración guardada.
            const { success, data } = await getDispositivoByTipo(
                TIPO_DISPOSITIVO_IMPRESORA
            );

            if (cancelled) return;

            if (!success || !data?.configuracion) {
                setPrinter(null);
                return;
            }

            // 3. Parsear configuración.
            const config =
                typeof data.configuracion === "string"
                    ? JSON.parse(data.configuracion)
                    : data.configuracion;


            // 4. Guardar configuración.
            if (!config.dispositivo || !config.configuracion) {
                setPrinter(null);
                return;
            }

            setPrinter({
                printerInfo: config.dispositivo,
                printerConfig: config.configuracion,
            });
        };

        initialize().catch((error) => {
            console.error("Error inicializando PrinterProvider:", error);
        });

        return () => {
            cancelled = true;
            unlistenJobStatus?.();
        };
    }, [dispatch]);

    const updatePrinterConfiguration = (
        printerInfo: PrinterInfo,
        printerConfig: PrinterConfig
    ) => {
        setPrinter({
            printerInfo: printerInfo,
            printerConfig: printerConfig,
        });
    };

    return (
        <PrinterContext.Provider
            value={{
                printerJobStatus,
                printerInfo: printer?.printerInfo ?? null,
                printerConfig: printer?.printerConfig ?? null,
                updatePrinterConfiguration
            }}
        >
            {children}
        </PrinterContext.Provider>
    );
};
