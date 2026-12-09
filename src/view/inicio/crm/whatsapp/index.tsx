
import { useEffect, useState } from "react";
import {
    Settings,
    MessageCircle,
    QrCode,
    RefreshCw,
    Power,
    Trash2,
    Send,
    FileText,
    Smartphone,
} from "lucide-react";

import ContainerWrapper from "@/components/Container";
import Title from "@/components/Title";
import { useHistory } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import {
    createSessionWhatsApp,
    deleteSessionWhatsApp,
    getQrWhatsApp,
    logoutWhatsApp,
    restartWhatsApp,
    statusWhatsApp
} from "@/network/rest/api-client";

import { alertKit } from "alert-kit";
import { cn } from "@/lib/utils";
import { useAppDispatch } from "@/redux/hooks";
import { whatsAppAsync } from "@/redux/whatsappSlice";

type WhatsAppStatus =
    | "connected"
    | "qr"
    | "connecting"
    | "logged_out"
    | "replaced"
    | "unknown";

interface WhatsAppSession {
    id: string;
    name: string;
    phone: string;
    connected: boolean;
}

const WhatsApp = () => {
    const history = useHistory();
    const dispatch = useAppDispatch();

    // Estado de la sesión
    const [sessionName, setSessionName] = useState("Mi empresa");
    const [status, setStatus] = useState<WhatsAppStatus>("unknown");
    const [qr, setQr] = useState<string | null>(null);
    const [showQr, setShowQr] = useState(false);
    const [sessionInfo, setSessionInfo] = useState<WhatsAppSession | null>(null);

    // Estados de carga
    const [loading, setLoading] = useState(false);

    // Datos para pruebas
    const [phone, setPhone] = useState("");
    const [message, setMessage] = useState("");
    const [documentUrl, setDocumentUrl] = useState("");
    const [filename, setFilename] = useState("documento.pdf");
    const [caption, setCaption] = useState("");

    // Configuración visual de estados
    const statusConfig = {
        connected: {
            label: "Conectado",
            className: "bg-green-100 text-green-700",
            dot: "bg-green-500"
        },
        qr: {
            label: "Esperando QR",
            className: "bg-blue-100 text-blue-700",
            dot: "bg-blue-500"
        },
        connecting: {
            label: "Conectando",
            className: "bg-yellow-100 text-yellow-700",
            dot: "bg-yellow-500"
        },
        logged_out: {
            label: "Sesión cerrada",
            className: "bg-orange-100 text-orange-700",
            dot: "bg-orange-500"
        },
        replaced: {
            label: "Sesión reemplazada",
            className: "bg-red-100 text-red-700",
            dot: "bg-red-500"
        },
        unknown: {
            label: "Sin verificar",
            className: "bg-gray-100 text-gray-600",
            dot: "bg-gray-400"
        }
    };

    const StatusBadge = () => {
        const config = statusConfig[status];

        return (
            <span
                className={cn(
                    "inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium",
                    config.className
                )}
            >
                <span className={cn("h-2 w-2 rounded-full", config.dot)} />
                {config.label}
            </span>
        );
    };

    // Crear sesión
    const handleCreateSession = async () => {
        try {
            setLoading(true);

            const response = await createSessionWhatsApp();

            if (!response.success) {
                return alertKit.warning({
                    title: "WhatsApp",
                    message: response.message
                });
            }

            setStatus("connecting");
            setQr(null);
            setShowQr(true);

        } catch (error) {
            console.error(error);

            alertKit.warning({
                title: "WhatsApp",
                message: "No se pudo crear la sesión."
            });

        } finally {
            setLoading(false);
        }
    };

    // Consultar estado de la sesión
    const handleGetStatus = async () => {
        try {
            const response = await statusWhatsApp();

            if (!response.success) {
                if (response.status === 401) {
                    setStatus("unknown");
                    setSessionInfo(null);
                    setQr(null);
                    setShowQr(false);
                }

                return;
            }

            const data = response.data;

            // Guardar información de la sesión
            setSessionInfo({
                id: data.id,
                name: data.name,
                phone: data.phone,
                connected: data.connected
            });

            const currentStatus = data.status as WhatsAppStatus;

            setStatus(currentStatus);

            if (currentStatus === "connected") {
                setQr(null);
                setShowQr(false);
            } else if (currentStatus === "qr") {
                setShowQr(true);
            } else {
                setQr(null);
                setShowQr(false);
            }

        } catch (error) {
            console.error("Error consultando estado:", error);
        }
    };

    // Reiniciar sesión
    const handleRestart = async () => {
        try {
            setLoading(true);

            const response = await restartWhatsApp();

            if (!response.success) {
                return alertKit.warning({
                    title: "WhatsApp",
                    message: response.message
                });
            }

            setQr(null);
            setStatus("connecting");
            setShowQr(true);

            alertKit.success({
                title: "WhatsApp",
                message: "La sesión se está reiniciando."
            });

        } finally {
            setLoading(false);
        }
    };

    // Cerrar sesión
    const handleLogout = async () => {
        try {
            setLoading(true);

            const response = await logoutWhatsApp();

            if (!response.success) {
                return alertKit.warning({
                    title: "WhatsApp",
                    message: response.message
                });
            }

            setSessionInfo(prev =>
                prev ? { ...prev, connected: false } : null
            );
            setQr(null);
            setShowQr(false);
            setStatus("logged_out");

            alertKit.success({
                title: "WhatsApp",
                message: "Se desvinculó la sesión correctamente."
            });

        } finally {
            setLoading(false);
        }
    };

    // Eliminar sesión
    const handleDelete = async () => {
        try {
            setLoading(true);

            const response = await deleteSessionWhatsApp();

            if (!response.success) {
                return alertKit.warning({
                    title: "WhatsApp",
                    message: response.message
                });
            }

            setSessionInfo(null);
            setQr(null);
            setShowQr(false);
            setStatus("unknown");

            alertKit.success({
                title: "WhatsApp",
                message: "Se eliminó la sesión correctamente."
            });

        } finally {
            setLoading(false);
        }
    };

    // Enviar mensaje
    const handleSendText = async () => {
        dispatch(whatsAppAsync({
            type: 'whatsapp',
            payload: {
                to: phone,
                message: message,
                type: "text",
            }
        }));
    };

    // Enviar documento
    const handleSendDocument = async () => {
        dispatch(whatsAppAsync({
            type: 'whatsapp',
            payload: {
                to: phone,
                message: message,
                type: "pdf",
                url: documentUrl,
                filename: filename,
                caption: caption,
            }
        }));
    };

    // Consultar estado al cargar la vista
    useEffect(() => {
        handleGetStatus();
    }, []);

    // Consultar QR automáticamente cada 2 segundos
    useEffect(() => {
        if (!showQr) return;

        let active = true;
        let timer: ReturnType<typeof setTimeout>;

        const fetchQR = async () => {
            try {
                const response = await getQrWhatsApp();

                if (!active) return;

                if (!response.success) {
                    alertKit.warning({
                        title: "WhatsApp",
                        message: response.message
                    });

                    setShowQr(false);
                    return;
                }

                const data = response.data;

                setStatus(data.status);
                setQr(data.qr ?? null);

                // La sesión ya está conectada
                if (data.status === "connected") {
                    setQr(null);
                    setShowQr(false);
                    return;
                }

                // Continuar consultando
                timer = setTimeout(fetchQR, 2000);

            } catch (error) {
                console.error("Error consultando QR:", error);

                if (active) {
                    timer = setTimeout(fetchQR, 2000);
                }
            }
        };

        fetchQR();

        return () => {
            active = false;
            clearTimeout(timer);
        };

    }, [showQr]);

    const isConnected = sessionInfo?.connected ?? false;

    return (
        <ContainerWrapper>
            <Title
                title="WhatsApp"
                subTitle="Configuración"
                icon={<Settings size={20} />}
                handleGoBack={() => history.goBack()}
            />

            <div className="flex flex-col gap-5">

                {/* CONEXIÓN */}
                <section className="rounded border border-gray-200 bg-white p-5">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h5 className="flex items-center gap-2 font-semibold text-gray-800">
                                <Smartphone size={19} />
                                Conexión de WhatsApp
                            </h5>

                            <p className="mt-1 text-sm text-gray-500">
                                Configura y conecta tu cuenta de WhatsApp.
                            </p>
                        </div>

                        <StatusBadge />

                        {sessionInfo && (
                            <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                                <div className="grid gap-4 sm:grid-cols-2">

                                    <div>
                                        <p className="text-xs font-medium uppercase text-gray-500">
                                            Nombre de la sesión
                                        </p>
                                        <p className="mt-1 font-semibold text-gray-800">
                                            {sessionInfo.name}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs font-medium uppercase text-gray-500">
                                            Número de WhatsApp
                                        </p>
                                        <p className="mt-1 font-semibold text-gray-800">
                                            {sessionInfo.phone}
                                        </p>
                                    </div>

                                    <div className="sm:col-span-2">
                                        <p className="text-xs font-medium uppercase text-gray-500">
                                            ID de sesión
                                        </p>
                                        <p className="mt-1 font-mono text-sm text-gray-600">
                                            {sessionInfo.id}
                                        </p>
                                    </div>

                                </div>
                            </div>
                        )}
                    </div>

                    {/* <div className="grid gap-4 md:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Nombre de la sesión
                            </label>

                            <Input
                                value={sessionName}
                                onChange={(e) => setSessionName(e.target.value)}
                                placeholder="Mi empresa"
                                className="w-full"
                            />
                        </div> 

                        <div className="flex items-end">
                            <Button
                                variant="success"
                                onClick={handleCreateSession}
                                className="w-full"
                                disabled={loading || !sessionName.trim()}
                            >
                                <MessageCircle size={17} />
                                Crear sesión
                            </Button>
                        </div>
                    </div> */}

                    <div className="mt-5 flex flex-col md:flex-row gap-3 border-t border-gray-100 pt-4">
                        <Button
                            variant="success"
                            onClick={handleCreateSession}
                            className="w-full"
                            disabled={loading || !sessionName.trim()}
                        >
                            <MessageCircle size={17} />
                            Crear sesión
                        </Button>

                        <Button
                            variant="outline"
                            onClick={handleGetStatus}
                            className="w-full"
                            disabled={loading}
                        >
                            <RefreshCw size={16} />
                            Consultar estado
                        </Button>
                    </div>

                    {/* QR */}
                    {showQr && (
                        <div className="mt-5 flex flex-col items-center rounded-lg bg-gray-50 p-5">
                            {qr ? (
                                <>
                                    <p className="mb-3 text-sm font-medium text-gray-700">
                                        Escanea el código QR desde WhatsApp
                                    </p>

                                    <img
                                        src={qr}
                                        alt="WhatsApp QR"
                                        className="h-56 w-56 rounded-lg bg-white object-contain"
                                    />
                                </>
                            ) : (
                                <div className="flex flex-col items-center gap-3 py-8">
                                    <QrCode size={35} className="text-gray-400" />

                                    <p className="text-sm text-gray-500">
                                        Esperando código QR...
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </section>

                {/* ADMINISTRACIÓN */}
                <section className="rounded border border-gray-200 bg-white p-5">
                    <h5 className="mb-1 flex items-center gap-2 font-semibold text-gray-800">
                        <Settings size={19} />
                        Administración de sesión
                    </h5>

                    <p className="mb-5 text-sm text-gray-500">
                        Gestiona el estado de tu conexión.
                    </p>

                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="info"
                            onClick={handleRestart}
                            disabled={loading}
                        >
                            <RefreshCw size={16} />
                            Reiniciar
                        </Button>

                        <Button
                            variant="warning"
                            onClick={handleLogout}
                            disabled={loading}
                        >
                            <Power size={16} />
                            Cerrar sesión
                        </Button>

                        <Button
                            variant="error"
                            onClick={handleDelete}
                            disabled={loading}
                        >
                            <Trash2 size={16} />
                            Eliminar sesión
                        </Button>
                    </div>
                </section>

                {/* PRUEBAS */}
                <section className="rounded border border-gray-200 bg-white p-5">
                    <h5 className="mb-1 flex items-center gap-2 font-semibold text-gray-800">
                        <Send size={19} />
                        Enviar mensaje de prueba
                    </h5>

                    <p className="mb-5 text-sm text-gray-500">
                        Comprueba el funcionamiento del servicio de WhatsApp.
                    </p>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="md:col-span-2">
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Número de teléfono
                            </label>

                            <Input
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="51999888777"
                                className="w-full"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Mensaje
                            </label>

                            <Textarea
                                rows={3}
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Hola, este es un mensaje de prueba."
                            />
                        </div>

                        <div className="md:col-span-2">
                            <Button
                                variant="success"
                                onClick={handleSendText}
                                disabled={
                                    loading ||
                                    !isConnected ||
                                    !phone.trim() ||
                                    !message.trim()
                                }
                            >
                                <Send size={16} />
                                Enviar mensaje
                            </Button>
                        </div>
                    </div>

                    <div className="my-5 border-t border-gray-100" />

                    <h5 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-800">
                        <FileText size={17} />
                        Enviar documento PDF
                    </h5>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                URL del documento
                            </label>

                            <Input
                                value={documentUrl}
                                onChange={(e) => setDocumentUrl(e.target.value)}
                                placeholder="https://servidor.com/factura.pdf"
                                className="w-full"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Nombre del archivo
                            </label>

                            <Input
                                value={filename}
                                onChange={(e) => setFilename(e.target.value)}
                                className="w-full"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Descripción
                            </label>

                            <Input
                                value={caption}
                                onChange={(e) => setCaption(e.target.value)}
                                placeholder="Adjuntamos tu documento."
                                className="w-full"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <Button
                                variant="success"
                                onClick={handleSendDocument}
                                disabled={
                                    loading ||
                                    !isConnected ||
                                    !phone.trim() ||
                                    !documentUrl.trim() ||
                                    !filename.trim()
                                }
                            >
                                <FileText size={16} />
                                Enviar documento
                            </Button>
                        </div>
                    </div>
                </section>

            </div>
        </ContainerWrapper>
    );
};

export default WhatsApp;
