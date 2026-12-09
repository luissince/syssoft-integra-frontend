
import {
    forwardRef,
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
} from "react";

import type {
    ClipboardEventHandler,
    ChangeEvent,
} from "react";

import {
    handlePasteFloat,
    isNumeric,
} from "../../../../../../helper/utils.helper";

import {
    TIPO_TRATAMIENTO_PRODUCTO_VALOR_MONETARIO,
} from "../../../../../../model/types/tipo-tratamiento-producto";

import { CustomModalForm } from "../../../../../../components/CustomModal";
import Input from "../../../../../../components/Input";
import Button from "../../../../../../components/Button";
import { alertKit } from "alert-kit";
import { useScale } from "@/hooks/use-scale";

// ========== TYPES ==========

interface Producto {
    idProducto: number;
    idInventario: number;
    idTipoTratamientoProducto: string;
}

interface Inventario {
    idInventario: number;
}

interface DetalleVentaItem {
    idProducto: number;
    inventarios: Inventario[];
}

interface ModalAgregarProps {
    isOpen: boolean;
    onClose: () => void;
    detalleVenta: DetalleVentaItem[];
    handleAdd: (producto: Producto, cantidad: string) => void | Promise<void>;
}

export interface ModalAgregarRef {
    loadDatos: (
        titulo: string,
        subTitulo: string,
        producto: Producto
    ) => void;
}

interface ModalRef {
    handleOnClose: () => void | Promise<void>;
}

interface InputCantidadProps {
    label: string;
    value: string;
    onChange: (event: ChangeEvent<HTMLInputElement>) => void;
    onPaste?: ClipboardEventHandler<HTMLInputElement>;
}

// ========== COMPONENT ==========

const ModalAgregar = forwardRef<ModalAgregarRef, ModalAgregarProps>(
    (props, ref) => {

        const {
            isOpen,
            onClose,
            detalleVenta,
            handleAdd,
        } = props;

        // Balanza
        const { weight } = useScale();

        // States
        const [titulo, setTitulo] = useState("");
        const [subTitulo, setSubTitulo] = useState("");
        const [cantidad, setCantidad] = useState("");
        const [producto, setProducto] = useState<Producto | null>(null);

        // Refs
        const refModal = useRef<ModalRef>(null);
        const refCantidad = useRef<HTMLInputElement>(null);

        // ========== LOAD DATA ==========

        const loadDatos = (
            titulo: string,
            subTitulo: string,
            producto: Producto
        ) => {
            setTitulo(titulo);
            setSubTitulo(subTitulo);
            setProducto(producto);
        };

        useImperativeHandle(ref, () => ({
            loadDatos,
        }));

        // ========== SCALE ==========

        useEffect(() => {
            if (isOpen) {
                setCantidad(weight ?? "");
            }
        }, [weight, isOpen]);

        // ========== EVENTS ==========

        const handleOpenModal = () => {};

        const handleOnHiddenModal = async () => {
            setTitulo("");
            setSubTitulo("");
            setCantidad("");
            setProducto(null);
        };

        const handleInputCantidad = (
            event: ChangeEvent<HTMLInputElement>
        ) => {
            setCantidad(event.target.value);
        };

        const handleOnSubmit = async () => {

            if (!isNumeric(cantidad)) {
                alertKit.warning({
                    title: "Venta",
                    message: "Ingrese el valor solicitado.",
                }, () => {
                    refCantidad.current?.focus();
                });

                return;
            }

            if (Number(cantidad) <= 0) {
                alertKit.warning({
                    title: "Venta",
                    message: "La cantidad no puede ser menor a 0 o igual a 0.",
                }, () => {
                    refCantidad.current?.focus();
                });

                return;
            }

            if (!producto) {
                return;
            }

            if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_VALOR_MONETARIO
            ) {
                const existingItem = detalleVenta.find(
                    item => item.idProducto === producto.idProducto
                );

                if (existingItem) {
                    const existingInventario = existingItem.inventarios.some(
                        item => item.idInventario === producto.idInventario
                    );

                    if (!existingInventario) {
                        alertKit.warning({
                            title: "Venta",
                            message:
                                "Los productos con valor monetario se trabajan con un solo almacen y sin unidades.",
                        });

                        return;
                    }
                }
            }

            await refModal.current?.handleOnClose();

            await handleAdd(producto, cantidad);
        };

        // ========== RENDER ==========

        return (
            <CustomModalForm
                contentRef={refModal}
                isOpen={isOpen}
                onOpen={handleOpenModal}
                onHidden={handleOnHiddenModal}
                onClose={onClose}
                contentLabel="Modal Producto"
                titleHeader="Agregar Producto"
                onSubmit={handleOnSubmit}
                body={
                    <>
                        <h5 className="mb-2">{titulo}</h5>

                        <InputCantidad
                            ref={refCantidad}
                            label={subTitulo}
                            value={cantidad}
                            onChange={handleInputCantidad}
                            onPaste={handlePasteFloat}
                        />
                    </>
                }
                footer={
                    <>
                        <Button
                            type="submit"
                            className="btn-primary"
                        >
                            <i className="fa fa-plus"></i> Agregar
                        </Button>

                        <Button
                            className="btn-danger"
                            onClick={async () =>
                                await refModal.current?.handleOnClose()
                            }
                        >
                            <i className="fa fa-close"></i> Cerrar
                        </Button>
                    </>
                }
            />
        );
    }
);

// ========== INPUT CANTIDAD ==========

const InputCantidad = forwardRef<HTMLInputElement, InputCantidadProps>(
    ({ label, value, onChange, onPaste }, ref) => {

        return (
            <Input
                autoFocus={true}
                type="text"
                inputMode="decimal"
                enterKeyHint="done"
                label={label}
                placeholder="0.00"
                role="float"
                ref={ref}
                value={value}
                onChange={onChange}
                onPaste={onPaste}
            />
        );
    }
);

ModalAgregar.displayName = "ModalAgregar";
InputCantidad.displayName = "InputCantidad";

export default ModalAgregar;
