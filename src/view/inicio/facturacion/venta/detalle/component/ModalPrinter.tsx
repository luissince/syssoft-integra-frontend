
import React, { useState, useRef } from "react";
import CustomModal, {
    CustomModalContentBody,
    CustomModalContentFooter,
    CustomModalContentHeader,
    CustomModalContentScroll
} from "@/components/CustomModal";

import PrinterPlugin, {
    BluetoothDevice,
    PaperSize,
    PrinterConfig,
    PrinterPresets,
    PrinterInfo
} from "@/model/class/plugin-printer-escpos";

import { alertKit } from "alert-kit";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

interface Props {
    isOpen: boolean;
    handleConfirm: (printer: PrinterInfo, config: PrinterConfig) => void;
    handleClose: () => void;
}

const ModalPrinter: React.FC<Props> = ({
    isOpen,
    handleConfirm,
    handleClose
}) => {
    const refModal = useRef<any>(null);

    const [selectedSize, setSelectedSize] = useState<PaperSize>("80mm");

    const [bluetooth, setBluetooth] = useState<BluetoothDevice[]>([]);
    const [usb, setUsb] = useState<PrinterInfo[]>([]);
    const [selectedPrinter, setSelectedPrinter] = useState<PrinterInfo>();

    // Configuración personalizada
    const [customConfig, setCustomConfig] = useState<PrinterConfig>({
        paperSize: "custom",
        paperWidthMm: 80,
        paperHeightMm: 0,
        printableWidthMm: 72,
        dpi: 203
    });

    /**
     * Cargar impresoras al abrir modal
     */
    const onOpen = async () => {
        try {
            alertKit.loading({ title: "Cargando impresoras..." });

            const printers = await PrinterPlugin.listPrinters();

            setUsb(printers);

            alertKit.close();
        } catch (error) {
            alertKit.close();

            alertKit.warning({
                title: "Impresión",
                message: "No se pudieron cargar las impresoras. Asegúrese de que estén encendidas y conectadas.",
            });
        }
    };

    /**
     * Resetear estados al cerrar
     */
    const onHidden = () => {
        setBluetooth([]);
        setUsb([]);
        setSelectedPrinter(undefined);
        setSelectedSize("80mm");
    };

    /**
     * Seleccionar preset
     */
    const handleSelectSize = (size: PaperSize) => {
        setSelectedSize(size);
    };

    /**
     * Actualizar configuración personalizada
     */
    const handleCustomChange = (
        field: keyof PrinterConfig,
        value: string
    ) => {
        const numericValue = value === "" ? 0 : Number(value);

        if (!Number.isFinite(numericValue) || numericValue < 0) {
            return;
        }

        setCustomConfig(prev => ({
            ...prev,
            [field]: numericValue,
            paperSize: "custom",
        }));
    };

    /**
     * Obtener configuración seleccionada
     */
    const getPrinterConfig = (): PrinterConfig => {
        switch (selectedSize) {
            case "a4":
                return PrinterPresets.A4;

            case "80mm":
                return PrinterPresets.MM80;

            case "58mm":
                return PrinterPresets.MM58;

            case "custom":
                return {
                    ...customConfig,
                    paperSize: "custom",
                    paperHeightMm:
                        customConfig.paperHeightMm || undefined,
                    printableWidthMm:
                        customConfig.printableWidthMm || undefined,
                };
        }
    };

    /**
     * Seleccionar impresora
     */
    const handleSelectPrinter = async (device: PrinterInfo) => {
        setSelectedPrinter(device);
    };

    /**
     * Confirmar selección
     */
    const handleConfirmPrint = async () => {
        if (!selectedPrinter) {
            return alertKit.warning({
                title: "Impresión",
                message: "Por favor seleccione una impresora.",
            });
        }

        const config = getPrinterConfig();

        if (
            config.paperWidthMm <= 0 ||
            config.dpi <= 0 ||
            config.printableWidthMm <= 0
        ) {
            return alertKit.warning({
                title: "Configuración",
                message: "Verifique el ancho del papel, DPI y ancho imprimible.",
            });
        }

        handleConfirm(selectedPrinter, config);

        await refModal.current.handleOnClose();
    };

    const paperOptions: {
        value: PaperSize;
        label: string;
        description: string;
    }[] = [
            {
                value: "a4",
                label: "A4",
                description: "210 × 297 mm",
            },
            {
                value: "80mm",
                label: "80 mm",
                description: "Papel térmico",
            },
            {
                value: "58mm",
                label: "58 mm",
                description: "Papel térmico",
            },
            {
                value: "custom",
                label: "Personalizado",
                description: "Configurar dimensiones",
            },
        ];

    return (
        <CustomModal
            ref={refModal}
            isOpen={isOpen}
            onOpen={onOpen}
            onHidden={onHidden}
            onClose={handleClose}
            contentLabel="Impresoras"
            shouldCloseOnOverlayClick
            shouldCloseOnEsc
            className="h-[80%]"
        >
            <CustomModalContentScroll>
                <CustomModalContentHeader
                    contentRef={refModal}
                    showClose
                    isMoveable
                >
                    Seleccionar impresora
                </CustomModalContentHeader>

                <CustomModalContentBody>
                    {/* Tamaño de papel */}
                    <div className="mb-5">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Tamaño de papel
                        </label>

                        <div className="grid grid-cols-2 gap-2">
                            {paperOptions.map(option => (
                                <button
                                    key={option.value}
                                    type="button"
                                    className={cn(
                                        "p-3 text-left rounded-lg border transition-colors",
                                        selectedSize === option.value
                                            ? "border-blue-500 bg-blue-50 text-blue-700"
                                            : "border-gray-200 text-gray-700 hover:bg-gray-50"
                                    )}
                                    onClick={() => handleSelectSize(option.value)}
                                >
                                    <div className="font-medium">
                                        {option.label}
                                    </div>

                                    <div className="text-xs opacity-70">
                                        {option.description}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Configuración personalizada */}
                    {selectedSize === "custom" && (
                        <div className="mb-5 p-4 border rounded-lg space-y-3">
                            <h4 className="text-sm font-semibold text-gray-800">
                                Configuración personalizada
                            </h4>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-xs text-gray-600">
                                        Ancho del papel (mm)
                                    </label>

                                    <Input
                                        value={customConfig.paperWidthMm}
                                        onChange={e =>
                                            handleCustomChange(
                                                "paperWidthMm",
                                                e.target.value
                                            )
                                        }
                                    />
                                </div>

                                <div>
                                    <label className="text-xs text-gray-600">
                                        Alto del papel (mm)
                                    </label>

                                    <Input
                                        placeholder="Variable"
                                        value={customConfig.paperHeightMm || ""}
                                        onChange={e =>
                                            handleCustomChange(
                                                "paperHeightMm",
                                                e.target.value
                                            )
                                        }
                                    />
                                </div>

                                <div>
                                    <label className="text-xs text-gray-600">
                                        Resolución (DPI)
                                    </label>

                                    <Input
                                        value={customConfig.dpi}
                                        onChange={e =>
                                            handleCustomChange(
                                                "dpi",
                                                e.target.value
                                            )
                                        }
                                    />
                                </div>

                                <div>
                                    <label className="text-xs text-gray-600">
                                        Área de impresion (mm)
                                    </label>

                                    <Input
                                        min="1"
                                        value={customConfig.printableWidthMm}
                                        onChange={e =>
                                            handleCustomChange(
                                                "printableWidthMm",
                                                e.target.value
                                            )
                                        }
                                    />
                                </div>
                        
                            </div>

                            <p className="text-xs text-gray-500">
                                El alto es opcional para rollos térmicos.
                                El ancho imprimible debe corresponder al área real
                                del cabezal, no necesariamente al ancho total del papel.
                            </p>
                        </div>
                    )}

                    {/* Impresoras USB */}
                    <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">
                            Impresoras USB
                        </h4>

                        {usb.length === 0 ? (
                            <p className="text-sm text-gray-500">
                                No se detectaron impresoras USB.
                            </p>
                        ) : (
                            <div className="space-y-2">
                                {usb.map((dev, i) => (
                                    <button
                                        key={`${dev.vendorId}-${dev.productId}-${dev.bus}-${dev.address}`}
                                        type="button"
                                        className={cn(
                                            "w-full text-left p-3 rounded border",
                                            selectedPrinter?.bus === dev.bus &&
                                                selectedPrinter?.address === dev.address
                                                ? "border-blue-500 bg-blue-50"
                                                : "border-gray-200 hover:bg-gray-50"
                                        )}
                                        onClick={() => handleSelectPrinter(dev)}
                                    >
                                        <div className="font-medium text-gray-800">
                                            {dev.name}
                                        </div>

                                        <div className="text-xs text-gray-500">
                                            VID: {dev.vendorId} / PID: {dev.productId}
                                        </div>

                                        <div className="text-xs text-gray-500">
                                            {dev.manufacturer}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </CustomModalContentBody>

                <CustomModalContentFooter>
                    <button
                        type="button"
                        className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50"
                        onClick={handleClose}
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                        onClick={handleConfirmPrint}
                        disabled={!selectedPrinter}
                    >
                        Confirmar
                    </button>
                </CustomModalContentFooter>
            </CustomModalContentScroll>
        </CustomModal>
    );
};

export default ModalPrinter;
