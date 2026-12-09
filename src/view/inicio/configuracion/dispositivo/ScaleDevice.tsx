
import { useCallback, useEffect, useRef, useState } from "react";
import {
    Scale,
    RefreshCw,
    Save,
    Plug,
    CheckCircle2,
    CircleAlert,
    Wifi,
    WifiOff,
    Loader2,
    Gauge,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    ScalePlugin,
    SerialDevice,
    formatWeight,
} from "@/model/class/plugin-scale";
import { alertKit } from "alert-kit";
import { saveDispostivo, getDispositivoByTipo } from "@/network/rest/api-client";
import DispositivoInterface from "@/model/ts/interface/dispositivo.interface";
import { useAppSelector } from "@/redux/hooks";
import { TIPO_DISPOSITIVO_BALANZA } from "@/model/types/tipo-dispositivo";
import { useScale } from "@/hooks/use-scale";
import { isTauri } from "@tauri-apps/api/core";

const ScaleDevice = () => {
    const token = useAppSelector((state) => state.principal);
    const { weight, status } = useScale();

    // =====================================================
    // ESTADOS Y REFERENCIAS
    // =====================================================

    // Puertos seriales detectados por el sistema.
    const [ports, setPorts] = useState<SerialDevice[]>([]);
    const [selectedPort, setSelectedPort] = useState<SerialDevice | null>(null);

    // Estados de carga y operaciones.
    const [loadingPorts, setLoadingPorts] = useState(false);
    const [connecting, setConnecting] = useState(false);
    const [savingScale, setSavingScale] = useState(false);

    // Referencia para enfocar el selector de puertos.
    const refSelectedPort = useRef<HTMLButtonElement>(null);

    // Indica si la balanza está conectada o leyendo información.
    const isConnectedScale =
        status === "connected" || status === "reading";

    // =====================================================
    // CARGAR PUERTOS SERIALES
    // =====================================================

    /**
     * Obtiene los puertos seriales disponibles.
     * Retorna la lista para poder reutilizarla en la carga
     * de la configuración guardada.
     */
    const loadPorts = useCallback(async (): Promise<SerialDevice[]> => {
        if (!isTauri()) return;

        setLoadingPorts(true);

        try {
            const response = await ScalePlugin.listPorts();

            setPorts(response);

            return response;
        } catch (error) {
            console.error("Error listando puertos:", error);
            return [];
        } finally {
            setLoadingPorts(false);
        }
    }, []);

    // =====================================================
    // CARGAR CONFIGURACIÓN GUARDADA
    // =====================================================

    /**
     * Consulta la configuración de la balanza guardada
     * en la base de datos y selecciona el puerto correspondiente.
     */
    const loadScaleConfig = useCallback(async (availablePorts: SerialDevice[]) => {
        if (!isTauri()) return;

        try {
            const { success, data } = await getDispositivoByTipo(
                TIPO_DISPOSITIVO_BALANZA
            );

            if (!success || !data?.configuracion) return;

            // La configuración puede llegar como JSON o como objeto,
            // dependiendo de cómo la devuelva el backend.
            const savedPort: SerialDevice =
                typeof data.configuracion === "string"
                    ? JSON.parse(data.configuracion)
                    : data.configuracion;

            // Busca el puerto guardado entre los puertos disponibles.
            const port = availablePorts.find(
                (item) => item.portName === savedPort.portName
            );

            setSelectedPort(port ?? null);

        } catch (error) {
            console.error("Error cargando configuración de balanza:", error);
        }
    }, []);

    // =====================================================
    // CONECTAR Y DESCONECTAR
    // =====================================================

    /**
     * Conecta la balanza utilizando el puerto seleccionado.
     */
    const handleConnect = async () => {
        if (!selectedPort) {
            alertKit.warning({
                title: "Dispositivo",
                message: "Seleccione un puerto serial"
            });
            refSelectedPort.current?.focus();
            return;
        }

        setConnecting(true);

        try {
            await ScalePlugin.connect(selectedPort.portName);
        } catch (error) {
            console.error("Error conectando balanza:", error);
            alertKit.warning({
                title: "Balanza",
                message: String(error),
            });
        } finally {
            setConnecting(false);
        }
    };

    /**
     * Desconecta la balanza y actualiza su estado.
     */
    const handleDisconnect = async () => {
        try {
            await ScalePlugin.disconnect();
        } catch (error) {
            console.error("Error desconectando balanza:", error);
        }
    };

    // =====================================================
    // GUARDAR CONFIGURACIÓN
    // =====================================================

    /**
     * Guarda el puerto seleccionado en la base de datos.
     * Si ya existe una configuración para el tipo de balanza,
     * el backend se encarga de actualizarla.
     */
    const handleSaveScale = async () => {
        if (!selectedPort) {
            alertKit.warning({
                title: "Dispositivo",
                message: "Seleccione un puerto serial"
            });
            refSelectedPort.current?.focus();
            return;
        }

        const accept = await alertKit.question({
            title: "Dispositivo",
            message: "¿Estás seguro de continuar?",
            acceptButton: {
                html: "<i class='fa fa-check'></i> Aceptar",
            },
            cancelButton: {
                html: "<i class='fa fa-close'></i> Cancelar",
            },
        });

        if (!accept) return;

        setSavingScale(true);

        try {
            alertKit.loading({
                message: "Procesando información...",
            });

            const body: DispositivoInterface = {
                idTipoDispositivo: TIPO_DISPOSITIVO_BALANZA,
                nombre: selectedPort.portName,
                configuracion: JSON.stringify(selectedPort),
                idUsuario: token.userToken.idUsuario,
            };

            const { success, data, message } = await saveDispostivo(body);

            if (!success) {
                return alertKit.warning({
                    title: "Dispositivo",
                    message
                });
            }

            alertKit.success({
                title: "Dispositivo",
                message: data
            });

        } finally {
            setSavingScale(false);
        }
    };

    // =====================================================
    // INICIALIZACIÓN Y MONITOREO
    // =====================================================

    /**
     * Al iniciar el componente:
     * 1. Carga los puertos disponibles.
     * 2. Recupera la configuración guardada.
     * 3. Consulta el estado actual de la balanza.
     */
    useEffect(() => {
        const initialize = async () => {
            const availablePorts = await loadPorts();

            await loadScaleConfig(availablePorts);
        };

        initialize();
    }, [loadPorts, loadScaleConfig]);

    // =====================================================
    // INFORMACIÓN DEL ESTADO
    // =====================================================

    /**
     * Devuelve el texto correspondiente al estado actual.
     */
    const statusLabel = () => {
        if (typeof status === "object") {
            return status.error;
        }

        const labels: Record<string, string> = {
            connecting: "Conectando...",
            connected: "Conectado correctamente",
            reading: "Leyendo peso correctamente",
            disconnected: "Desconectado",
            noSignal: "Sin señal de la balanza",
        };

        return labels[status] ?? "Estado desconocido";
    };

    const scaleHasError = typeof status === "object";

    const formattedWeight = formatWeight(weight);

    return (
        <section className="border rounded bg-white overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b gap-3">
                <div className="flex flex-col md:flex-row items-center gap-3">
                    <div className="w-14 h-14 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                        <Scale size={28} />
                    </div>

                    <div>
                        <h3 className="text-lg font-semibold">
                            Balanza electrónica
                        </h3>
                        <p className="text-sm text-muted-foreground">
                            Conecte y monitoree su balanza digital
                        </p>
                    </div>
                </div>

                <div className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-full ${isConnectedScale
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-500"
                    }`}>
                    {isConnectedScale ? <Wifi size={15} /> : <WifiOff size={15} />}
                    {isConnectedScale ? "Conectada" : "Desconectada"}
                </div>
            </div>

            <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-green-50 rounded-xl p-5 flex flex-col justify-center min-h-[175px]">
                    <p className="text-sm font-medium text-green-800">
                        Peso actual
                    </p>

                    <div className="flex items-center gap-3 mt-3">
                        <Gauge size={34} className="text-green-700" />

                        <div className="flex items-baseline gap-2">
                            <span className="text-4xl sm:text-5xl font-bold text-green-800 tabular-nums">
                                {formattedWeight.value}
                            </span>
                            <span className="text-xl font-semibold text-green-800">
                                {formattedWeight.unit}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 mt-4 text-sm text-green-700">
                        <span className={`w-2 h-2 rounded-full ${isConnectedScale && !scaleHasError
                            ? "bg-green-500 animate-pulse"
                            : "bg-gray-400"
                            }`} />
                        {statusLabel()}
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="space-y-2">
                        <div className="flex justify-between items-center">
                            <label className="text-sm font-semibold">
                                Puerto serial
                            </label>

                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={loadPorts}
                                disabled={loadingPorts}
                            >
                                <RefreshCw
                                    size={15}
                                    className={loadingPorts ? "animate-spin" : ""}
                                />
                                Actualizar
                            </Button>
                        </div>

                        <Select
                            value={selectedPort?.portName ?? ""}
                            disabled={isConnectedScale}
                            onValueChange={(value) => {
                                const port = ports.find(
                                    (item) => item.portName === value
                                );
                                setSelectedPort(port);
                            }}
                        >
                            <SelectTrigger ref={refSelectedPort}>
                                <SelectValue placeholder="- Seleccione un puerto -" />
                            </SelectTrigger>

                            <SelectContent>
                                {ports.map((port) => (
                                    <SelectItem
                                        key={port.portName}
                                        value={port.portName}
                                    >
                                        {port.portName} - {port.deviceType}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-semibold">
                            Estado de conexión
                        </label>

                        <div className="flex items-center gap-2 text-sm">
                            {isConnectedScale ? (
                                <CheckCircle2 size={17} className="text-green-600" />
                            ) : (
                                <CircleAlert size={17} className="text-gray-400" />
                            )}

                            <span className="text-muted-foreground">
                                {statusLabel()}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                        {isConnectedScale ? (
                            <Button
                                variant="destructive"
                                className="flex-1"
                                onClick={handleDisconnect}
                            >
                                <Plug size={16} className="mr-2" />
                                Desconectar
                            </Button>
                        ) : (
                            <Button
                                className="flex-1"
                                onClick={handleConnect}
                                disabled={!selectedPort || connecting}
                            >
                                {connecting
                                    ? <Loader2 size={16} className="animate-spin mr-2" />
                                    : <Plug size={16} className="mr-2" />}
                                Conectar
                            </Button>
                        )}

                        <Button
                            variant="outline"
                            onClick={handleSaveScale}
                            disabled={!selectedPort || savingScale}
                        >
                            {savingScale
                                ? <Loader2 size={16} className="animate-spin mr-2" />
                                : <Save size={16} className="mr-2" />}
                            Guardar balanza
                        </Button>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default ScaleDevice;
