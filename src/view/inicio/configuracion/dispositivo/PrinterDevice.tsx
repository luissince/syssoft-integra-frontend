
import { useCallback, useEffect, useRef, useState } from "react";
import {
    Printer,
    RefreshCw,
    Save,
    Plug,
    CircleAlert,
    Wifi,
    WifiOff,
    Loader2,
    Ruler,
    PrinterCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import PrinterPlugin, {
    PrinterInfo,
    PrinterConfig,
    PrinterPresets,
    PrinterCommands,
    PaperSize,
    PrinterAvailability,
} from "@/model/class/plugin-printer-escpos";
import { cn } from "@/lib/utils";
import { alertKit } from "alert-kit";
import DispositivoInterface from "@/model/ts/interface/dispositivo.interface";
import { getDispositivoByTipo, saveDispostivo } from "@/network/rest/api-client";
import { useAppSelector } from "@/redux/hooks";
import { TIPO_DISPOSITIVO_IMPRESORA } from "@/model/types/tipo-dispositivo";
import { isEmpty } from "@/helper/utils.helper";
import { useAppDispatch } from "@/redux/hooks";
import { printAsync } from "@/redux/printer.slice";
import { isTauri } from "@tauri-apps/api/core";
import { usePrinter } from "@/hooks/use-printer";

const PrinterDevice = () => {

    // =====================================================
    // 1. ESTADOS Y REFERENCIAS
    // =====================================================

    const token = useAppSelector((state) => state.principal);
    const dispatch = useAppDispatch();
    const { updatePrinterConfiguration } = usePrinter();

    // Estado de conexión de la impresora
    const [printerConnected, setPrinterConnected] = useState<{
        availability: PrinterAvailability;
        message: string | null;
    }>({
        availability: "unavailable",
        message: null
    });

    const [connectingPrinter, setConnectingPrinter] = useState(false);

    // Impresoras USB detectadas y seleccionada
    const [printers, setPrinters] = useState<PrinterInfo[]>([]);
    const [selectedPrinter, setSelectedPrinter] = useState<PrinterInfo | null>(null);

    // Configuración de impresión
    const [paperSize, setPaperSize] = useState<PaperSize>();
    const [dpi, setDpi] = useState("");

    const [customConfig, setCustomConfig] = useState<PrinterConfig>({
        paperSize: "custom",
        paperWidthMm: 80,
        paperHeightMm: 0,
        printableWidthMm: 72,
        dpi: 203,
    });

    // Estados de operaciones
    const [loadingPrinters, setLoadingPrinters] = useState(false);
    const [printing, setPrinting] = useState(false);
    const [savingPrinter, setSavingPrinter] = useState(false);

    // Referencias para validaciones
    const refPaperSize = useRef<HTMLButtonElement>(null);
    const refDpi = useRef<HTMLButtonElement>(null);

    // Valores derivados
    const isPrinterConnected = printerConnected.availability === "available";

    // =====================================================
    // 2. CARGAR INFORMACIÓN DE LA IMPRESORA
    // =====================================================

    /**
     * Obtiene las impresoras USB disponibles.
     * Conserva la selección actual si sigue conectada.
     */
    const loadPrinters = useCallback(async () => {
        if (!isTauri()) return;

        setLoadingPrinters(true);

        try {
            const response = await PrinterPlugin.listPrinters();

            setPrinters(response);

            setSelectedPrinter((current) => {
                if (!current) return response[0] ?? null;

                return response.find((item) =>
                    item.productId === current.productId &&
                    item.vendorId === current.vendorId
                ) ?? null;
            });

            return response;

        } catch (error) {
            console.error("Error listando impresoras:", error);
            return [];

        } finally {
            setLoadingPrinters(false);
        }
    }, []);


    /**
     * Recupera la configuración guardada en el servidor.
     * Busca la impresora guardada entre los dispositivos detectados.
     */
    const loadPrinterConfig = async (availablePrinters: PrinterInfo[]) => {
        if (!isTauri()) return;

        try {
            const { data } = await getDispositivoByTipo(
                TIPO_DISPOSITIVO_IMPRESORA
            );

            if (!data) return;

            const config = JSON.parse(data.configuracion);

            const dispositivo = config.dispositivo as PrinterInfo;
            const configuracion = config.configuracion as PrinterConfig;

            // Identifica la impresora guardada entre las detectadas
            const printer = availablePrinters.find((item) =>
                item.productId === dispositivo.productId &&
                item.vendorId === dispositivo.vendorId
            ) ?? null;

            setSelectedPrinter(printer);

            // Recupera las preferencias de impresión
            setPaperSize(configuracion.paperSize);
            setDpi(String(configuracion.dpi));

            setCustomConfig({
                ...configuracion,
                paperHeightMm: configuracion.paperHeightMm ?? 0
            });

        } catch (error) {
            console.error("Error cargando configuración:", error);
        }
    };


    // =====================================================
    // 3. CONFIGURACIÓN DE IMPRESIÓN
    // =====================================================

    /**
     * Actualiza un campo de la configuración personalizada.
     */
    const handleCustomChange = (
        field: keyof PrinterConfig,
        value: string
    ) => {
        const numericValue = value === "" ? 0 : Number(value);

        if (!Number.isFinite(numericValue) || numericValue < 0) return;

        setCustomConfig((prev) => ({
            ...prev,
            [field]: numericValue,
        }));
    };


    /**
     * Construye la configuración final según el papel seleccionado.
     */
    const getPrinterConfig = (): PrinterConfig => {
        if (paperSize === "custom") {
            return {
                ...customConfig,
                paperSize: "custom",
                dpi: Number(dpi) || 0,
                paperHeightMm: customConfig.paperHeightMm || undefined,
                printableWidthMm: customConfig.printableWidthMm,
            };
        }

        return paperSize === "a4"
            ? PrinterPresets.A4
            : paperSize === "58mm"
                ? PrinterPresets.MM58
                : PrinterPresets.MM80;
    };


    // =====================================================
    // 4. CONEXIÓN Y DESCONEXIÓN
    // =====================================================

    /**
     * Conecta la impresora seleccionada.
     */
    const handlePrinterConnect = async () => {
        if (!selectedPrinter) return;

        setConnectingPrinter(true);

        try {
            const result = await PrinterPlugin.connect(selectedPrinter);

            setPrinterConnected({
                availability: result,
                message: "Sincronización correcta.",
            });

        } catch (error) {
            setPrinterConnected({
                availability: "unavailable",
                message: String(error) || "Error interno al tratar de sincronizar."
            });

        } finally {
            setConnectingPrinter(false);
        }
    };


    /**
     * Desconecta la impresora actual.
     */
    const handlePrinterDisconnect = async () => {
        setConnectingPrinter(true);

        try {
            await PrinterPlugin.disconnect();

            setPrinterConnected({
                availability: "unavailable",
                message: null
            });

        } catch (error) {
            console.error("Error desconectando impresora:", error);

        } finally {
            setConnectingPrinter(false);
        }
    };


    // =====================================================
    // 5. IMPRESIÓN DE PRUEBA
    // =====================================================

    /**
     * Imprime un comprobante de prueba para verificar
     * la comunicación y configuración de la impresora.
     */
    const handlePrintTest = async () => {
        if (!selectedPrinter) return;

        // Validar tamaño de papel
        if (!paperSize) {
            refPaperSize.current?.focus();

            return alertKit.warning({
                title: "Dispositivo",
                message: "Seleccione el tamaño de papel.",
            });
        }

        const config = getPrinterConfig();

        // Validar resolución
        if (config.paperSize === "custom" && !dpi) {
            return alertKit.warning({
                title: "Dispositivo",
                message: "Seleccione el DPI"
            }, () => {
                refDpi.current?.focus();
            });
        }

        // Validar dimensiones
        if (
            config.paperWidthMm <= 0 ||
            config.printableWidthMm <= 0
        ) {
            return alertKit.warning({
                title: "Dispositivo",
                message: "Verifique el ancho del papel y ancho imprimible.",
            });
        }

        dispatch(printAsync({
            printerInfo: selectedPrinter,
            prepareCommands: async () => {
                return [
                    PrinterCommands.center(),
                    PrinterCommands.bold(),
                    PrinterCommands.textSize(2, 2),
                    PrinterCommands.text("PRUEBA DE IMPRESION"),
                    PrinterCommands.newline(),

                    PrinterCommands.textSizeNormal(),
                    PrinterCommands.bold(false),
                    PrinterCommands.text("ESC/POS - RUST"),
                    PrinterCommands.newline(),

                    PrinterCommands.left(),
                    PrinterCommands.text("--------------------------------\n"),
                    PrinterCommands.text("Impresora: USB Portable Printer\n"),
                    PrinterCommands.text("Conexion: USB DIRECTA\n"),
                    PrinterCommands.text("Protocolo: ESC/POS\n"),
                    PrinterCommands.text("Estado: PRUEBA CORRECTA\n"),
                    PrinterCommands.text("--------------------------------\n"),

                    PrinterCommands.bold(),
                    PrinterCommands.center(),
                    PrinterCommands.text("Hola desde Rust!"),
                    PrinterCommands.feed(4),

                    PrinterCommands.qrCodeModel(),
                    PrinterCommands.qrCodeSize(6),
                    PrinterCommands.qrCodeErrorCorrection(49),
                    PrinterCommands.qrCodeStore("https://example.com"),
                    PrinterCommands.qrCodePrint(),
                    PrinterCommands.newline(),
                ];
            },
        }))
    };


    // =====================================================
    // 6. GUARDAR CONFIGURACIÓN
    // =====================================================

    /**
     * Valida y guarda la configuración de la impresora.
     * El backend determina si debe insertar o actualizar.
     */
    const handleSavePrinter = async () => {
        if (savingPrinter || !selectedPrinter) return;

        // Validar tamaño de papel
        if (!paperSize) {
            refPaperSize.current?.focus();

            return alertKit.warning({
                title: "Dispositivo",
                message: "Seleccione el tamaño de papel.",
            });
        }

        const config = getPrinterConfig();

        // Validar resolución
        if (config.paperSize === "custom" && !dpi) {
            return alertKit.warning({
                title: "Dispositivo",
                message: "Seleccione el DPI",
            }, () => {
                refDpi.current?.focus();
            });
        }

        // Validar dimensiones
        if (
            config.paperWidthMm <= 0 ||
            config.printableWidthMm <= 0
        ) {
            return alertKit.warning({
                title: "Dispositivo",
                message: "Verifique el ancho del papel y ancho imprimible.",
            });
        }

        // Confirmar operación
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

        setSavingPrinter(true);

        try {
            alertKit.loading({
                message: "Procesando información...",
            });

            const body: DispositivoInterface = {
                idTipoDispositivo: TIPO_DISPOSITIVO_IMPRESORA,
                nombre: selectedPrinter.name,
                configuracion: JSON.stringify({
                    dispositivo: selectedPrinter,
                    configuracion: config,
                }),
                idUsuario: token.userToken.idUsuario,
            };

            const { success, data, message } = await saveDispostivo(body);

            if (!success) {
                return alertKit.warning({
                    title: "Dispositivo",
                    message
                });
            }

            updatePrinterConfiguration(selectedPrinter, config);

            alertKit.success({
                title: "Dispositivo",
                message: data
            });

        } finally {
            setSavingPrinter(false);
        }
    };


    // =====================================================
    // 7. EFECTOS E INICIALIZACIÓN
    // =====================================================

    /**
     * Al iniciar:
     * 1. Detecta las impresoras USB.
     * 2. Recupera la configuración guardada.
     * 3. Selecciona la impresora si todavía está conectada.
     */
    useEffect(() => {
        const initialize = async () => {
            const availablePrinters = await loadPrinters();

            await loadPrinterConfig(availablePrinters);
        };

        initialize();

    }, [loadPrinters]);


    // =====================================================
    // 8. RENDERIZADO
    // =====================================================

    return (
        <section className="border rounded bg-white overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b gap-3">
                <div className="flex flex-col md:flex-row items-center gap-3">
                    <div className="w-14 h-14 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                        <Printer size={28} />
                    </div>

                    <div>
                        <h3 className="text-lg font-semibold">Impresora ESC/POS</h3>
                        <p className="text-sm text-muted-foreground">
                            Configure su impresora térmica
                        </p>
                    </div>
                </div>

                <div
                    className={cn(
                        "flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-full",
                        !isPrinterConnected && printerConnected.message ?
                            "bg-red-100 text-red-700"
                            : isPrinterConnected
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-100 text-gray-500"
                    )}>
                    {isPrinterConnected ? <Wifi size={15} /> : <WifiOff size={15} />}
                    <div>
                        <p className="text-xs">
                            {
                                !isPrinterConnected && printerConnected.message ?
                                    printerConnected.message
                                    : isPrinterConnected ? "Conectada" : "Desconectada"
                            }
                        </p>
                    </div>
                </div>
            </div>

            <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-sm font-semibold">
                            Dispositivo detectado
                        </label>

                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={loadPrinters}
                            disabled={loadingPrinters}
                        >
                            <RefreshCw
                                size={15}
                                className={loadingPrinters ? "animate-spin" : ""}
                            />
                            Actualizar
                        </Button>
                    </div>

                    <Select
                        value={selectedPrinter
                            ? `${selectedPrinter.bus}-${selectedPrinter.address}`
                            : ""}
                        disabled={isPrinterConnected || connectingPrinter}
                        onValueChange={(value) => {
                            const printer = printers.find(
                                (item) =>
                                    `${item.bus}-${item.address}` === value
                            );
                            setSelectedPrinter(printer ?? null);
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue placeholder="- Seleccione una impresora -" />
                        </SelectTrigger>

                        <SelectContent>
                            {printers.map((printer) => (
                                <SelectItem
                                    key={`${printer.bus}-${printer.address}`}
                                    value={`${printer.bus}-${printer.address}`}
                                >
                                    {printer.name} - {printer.manufacturer}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {selectedPrinter ? (
                        <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-4">
                            <Printer size={35} className="text-blue-600" />
                            <div className="min-w-0">
                                <p className="font-semibold">{selectedPrinter.name}</p>
                                <p className="text-xs text-muted-foreground">
                                    VID: {selectedPrinter.vendorId} · PID: {selectedPrinter.productId}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-4 text-muted-foreground">
                            {
                                loadingPrinters ?
                                    <CircleAlert size={25} />
                                    : isEmpty(printers) ? <CircleAlert size={25} /> : <Printer size={25} />
                            }
                            <span className="text-sm">
                                {loadingPrinters
                                    ? "Buscando impresoras..."
                                    : isEmpty(printers) ? "No se encontraron impresoras USB" : "Seleccione su impresora"}
                            </span>
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
                    <div className="space-y-2">
                        <label className="text-sm font-semibold">Tamaño de papel</label>
                        <Select
                            value={paperSize}
                            onValueChange={(value: PaperSize) => setPaperSize(value)}
                        >
                            <SelectTrigger ref={refPaperSize}>
                                <SelectValue placeholder="- Tamaño de papel -" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="80mm">80 mm</SelectItem>
                                <SelectItem value="58mm">58 mm</SelectItem>
                                <SelectItem value="a4">A4</SelectItem>
                                <SelectItem value="custom">Personalizado</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="sm:col-span-2 flex items-center gap-2 text-xs text-muted-foreground">
                        <Ruler size={16} />
                        Ancho de papel: {
                            paperSize === "a4" ? "210 mm"
                                : paperSize === "58mm" ? "58 mm"
                                    : paperSize === "custom" ? "Personalizado"
                                        : "80 mm"
                        }
                    </div>

                    {paperSize === "custom" && (
                        <div className="sm:col-span-2 p-4 border rounded-lg space-y-3">
                            <h4 className="text-sm font-semibold text-gray-800">
                                Configuración personalizada
                            </h4>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs text-gray-600">
                                        Ancho del papel (mm)
                                    </label>
                                    <Input
                                        type="number"
                                        min="1"
                                        value={customConfig.paperWidthMm}
                                        onChange={(e) => handleCustomChange("paperWidthMm", e.target.value)}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs text-gray-600">
                                        Alto del papel (mm)
                                    </label>
                                    <Input
                                        type="number"
                                        min="0"
                                        placeholder="Variable"
                                        value={customConfig.paperHeightMm || ""}
                                        onChange={(e) => handleCustomChange("paperHeightMm", e.target.value)}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs text-gray-600">
                                        Área imprimible (mm)
                                    </label>
                                    <Input
                                        type="number"
                                        min="1"
                                        value={customConfig.printableWidthMm}
                                        onChange={(e) => handleCustomChange("printableWidthMm", e.target.value)}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-sm">Resolución (DPI)</label>
                                    <Select
                                        value={dpi}
                                        onValueChange={setDpi}
                                    >
                                        <SelectTrigger ref={refDpi}>
                                            <SelectValue placeholder="- Tamaño de papel -" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="203">203 DPI</SelectItem>
                                            <SelectItem value="300">300 DPI</SelectItem>
                                            <SelectItem value="600">600 DPI</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <p className="text-xs text-gray-500">
                                El alto es opcional para rollos térmicos.
                                El ancho imprimible debe corresponder al área real
                                del cabezal, no necesariamente al ancho total del papel.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            <div className="border-t p-4 flex flex-col sm:flex-row justify-end gap-3">
                {isPrinterConnected ? (
                    <Button
                        variant="destructive"
                        onClick={handlePrinterDisconnect}
                        disabled={connectingPrinter || printing}
                    >
                        {connectingPrinter
                            ? <Loader2 size={16} className="animate-spin mr-2" />
                            : <Plug size={16} className="mr-2" />}
                        Desconectar
                    </Button>
                ) : (
                    <Button
                        onClick={handlePrinterConnect}
                        disabled={!selectedPrinter || connectingPrinter}
                    >
                        {connectingPrinter
                            ? <Loader2 size={16} className="animate-spin mr-2" />
                            : <Plug size={16} className="mr-2" />}
                        Conectar
                    </Button>
                )}

                <Button
                    variant="outline"
                    onClick={handlePrintTest}
                    disabled={!isPrinterConnected || printing || connectingPrinter}
                >
                    {printing
                        ? <Loader2 size={16} className="animate-spin mr-2" />
                        : <PrinterCheck size={16} className="mr-2" />}
                    Imprimir prueba
                </Button>

                <Button
                    variant="outline"
                    onClick={handleSavePrinter}
                    disabled={!selectedPrinter || !paperSize || savingPrinter}
                >
                    {savingPrinter
                        ? <Loader2 size={16} className="animate-spin mr-2" />
                        : <Save size={16} className="mr-2" />}
                    Guardar impresora
                </Button>
            </div>
        </section>
    );
};

export default PrinterDevice;
