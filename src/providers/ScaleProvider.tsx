
import { isTauri } from "@tauri-apps/api/core";

import {
    createContext,
    useEffect,
    useState,
    ReactNode
} from "react";

import { listen } from "@tauri-apps/api/event";
import { ConnectionStatus, ScalePlugin } from "@/model/class/plugin-scale";
import { getDispositivoByTipo } from "@/network/rest/api-client";
import { TIPO_DISPOSITIVO_BALANZA } from "@/model/types/tipo-dispositivo";

interface ScaleContextType {
    weight: string | null;
    status: ConnectionStatus;
}

export const ScaleContext = createContext<ScaleContextType | null>(null);

interface ScaleProviderProps {
    children: ReactNode;
}

export const ScaleProvider = ({ children }: ScaleProviderProps) => {

    const [weight, setWeight] = useState<string | null>(null);

    const [status, setStatus] = useState<ConnectionStatus>("disconnected");

    useEffect(() => {
        if (!isTauri()) {
            return;
        }

        let unlistenWeight: (() => void) | undefined;
        let unlistenStatus: (() => void) | undefined;
        let cancelled = false;

        const initialize = async () => {
            // 1. Registrar listeners.
            const stopWeight = await listen<string>(
                "scale-weight",
                (event) => setWeight(event.payload)
            );

            const stopStatus = await listen<ConnectionStatus>(
                "scale-status",
                (event) => setStatus(event.payload)
            );

            if (cancelled) {
                stopWeight();
                stopStatus();
                return;
            }

            unlistenWeight = stopWeight;
            unlistenStatus = stopStatus;

            // 2. Consultar configuración guardada.
            const { success, data } = await getDispositivoByTipo(
                TIPO_DISPOSITIVO_BALANZA
            );

            if (cancelled) return;

            // 3. Si no hay configuración, no conectar.
            if (!success || !data?.configuracion) {
                return;
            }

            const config =
                typeof data.configuracion === "string"
                    ? JSON.parse(data.configuracion)
                    : data.configuracion;

            // 4. Conectar automáticamente.
            await ScalePlugin.connect(config.portName);

            // 5. Consultar estado inicial.
            const current = await ScalePlugin.getStatus();

            if (!cancelled) {
                setWeight(current.weight);
                setStatus(current.status);
            }
        };

        initialize().catch(console.error);

        return () => {
            cancelled = true;
            unlistenWeight?.();
            unlistenStatus?.();
        };

    }, []);

    return (
        <ScaleContext.Provider value={{
            weight,
            status
        }}>
            {children}
        </ScaleContext.Provider>
    );
};
