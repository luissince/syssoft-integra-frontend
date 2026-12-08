import { Link } from 'react-router-dom';
import { images } from '../../helper';
import PropTypes from 'prop-types';
import { getStatePrivilegio } from '../../helper/utils.helper';
import { FACTURACION, REALIZAR_VENTA, VENTAS } from '../../model/types/menu';
import { useScreenSize } from '@/hooks/use-mobile';
import { isTauri } from "@tauri-apps/api/core";
import { useEffect, useState } from 'react';
import { useScale } from "@/hooks/use-scale";
import { FaBalanceScale } from 'react-icons/fa';
import { Printer, ShoppingCart, Unplug } from 'lucide-react';
import {
  ScalePlugin,
  formatWeight,
  type ScaleConnectionInfo
} from '@/model/class/plugin-scale';
import { Button } from '@/components/ui/button';
import { FaExclamationTriangle, FaWifi } from 'react-icons/fa';
import { cn } from '@/lib/utils';
import { X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { removePrinterJob } from '@/redux/printer.slice';

const Menu = (props) => {

  const isScreen = useScreenSize();
  const dispatch = useAppDispatch();

  const [showScaleInfo, setShowScaleInfo] = useState(false);
  const [scaleInfo, setScaleInfo] = useState<ScaleConnectionInfo | null>(null);
  const [disconnectingScale, setDisconnectingScale] = useState(false);

  const [isDesktop, setIsDesktop] = useState(false);

  const { status: scaleStatus, weight } = useScale();
  const printerJobs = useAppSelector(
    (state) => state.printer.jobs
  );

  const [showPrinterJobs, setShowPrinterJobs] = useState(false);

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const isPrinting = printerJobs.some(
    (job) => job.status === "printing"
  );

  useEffect(() => {
    setIsDesktop(isTauri());
  }, []);

  useEffect(() => {
    const timers = printerJobs
      .filter(job => job.status === "completed" && job.completedAt)
      .map(job => {
        const elapsed = Date.now() - job.completedAt!;
        const remaining = Math.max(0, 5000 - elapsed);

        return setTimeout(() => {
          dispatch(removePrinterJob({ id: job.id }));
        }, remaining);
      });

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [printerJobs, dispatch]);

  const add = getStatePrivilegio(
    props.token.userToken.menus,
    FACTURACION,
    VENTAS,
    REALIZAR_VENTA,
  );

  const handleSignIn = () => {
    window.localStorage.removeItem('login');
    window.localStorage.removeItem('project');
    window.location.href = '/';
  };

  const handleCloseSucursal = () => {
    window.localStorage.removeItem('project');
    props.clearSucursal();
    props.clearNoticacion();
    props.projectClose();
  };

  const handleShowScaleInfo = async () => {
    try {
      const info = await ScalePlugin.getConnectionInfo();

      setScaleInfo(info);
      setShowScaleInfo(true);
    } catch (error) {
      console.error("Error obteniendo información de balanza:", error);
    }
  };

  const handleDisconnectScale = async () => {
    try {
      setDisconnectingScale(true);

      await ScalePlugin.disconnect();

      const info = await ScalePlugin.getConnectionInfo();
      setScaleInfo(info);
    } catch (error) {
      console.error("Error desconectando balanza:", error);
    } finally {
      setDisconnectingScale(false);
    }
  };

  const getScaleStatusLabel = (status: ScaleConnectionInfo["status"]) => {
    if (typeof status === "object") {
      return status.error;
    }

    const labels = {
      connecting: "Conectando",
      connected: "Conectada",
      reading: "Recibiendo peso",
      disconnected: "Desconectada",
      noSignal: "Sin señal",
    };

    return labels[status] ?? status;
  };

  const isScaleConnected = scaleStatus === "connected" || scaleStatus === "reading";

  const isScaleReading = scaleStatus === "reading";

  const isScaleError = typeof scaleStatus === "object";

  const formattedWeight = formatWeight(weight);

  return (
    <header className="app-header">
      {
        !isScreen ? (
          <>
            <div className="app-sidebar__title">
              <img src={images.logo} alt="logo" />
              <p>SYSSOFT INTEGRA</p>
            </div>

            <button
              className="app-sidebar__toggle"
              onClick={props.onToggleSidebar}
            />

            {isDesktop && (
              <div className="flex items-center">

                {/* Indicador de balanza */}
                <div className="relative h-full">

                  <Button
                    variant="ghost"
                    title="Administrar balanza"
                    onClick={handleShowScaleInfo}
                    className="relative flex items-center gap-2 hover:bg-primary hover:text-white transition h-full rounded-none"
                  >
                    <div className="relative">
                      <FaBalanceScale className="!h-6 !w-6 text-gray-500" />

                      <span
                        className={cn(
                          "absolute -right-1 -top-1 h-2 w-2 rounded-full ring-2 ring-white dark:ring-gray-900",
                          isScaleConnected ? "bg-green-500" : "bg-red-500"
                        )}
                      />
                    </div>

                    <div className="flex flex-col leading-tight">
                      {isScaleReading ? (
                        <div className="flex items-baseline gap-1">
                          <span className="text-lg font-bold tabular-nums text-gray-800 dark:text-white">
                            {formattedWeight.value}
                          </span>

                          <span className="text-xs font-medium text-gray-500">
                            {formattedWeight.unit}
                          </span>
                        </div>
                      ) : (
                        <span
                          className={cn(
                            "text-xs font-medium",
                            isScaleError ? "text-red-500" : "text-gray-500"
                          )}
                        >
                          {isScaleError ? (
                            <FaExclamationTriangle title="Error de conexión" color="#e74c3c" />
                          ) : (
                            <FaWifi title="Sin conexión" color="#95a5a6" />
                          )}
                        </span>
                      )}
                    </div>
                  </Button>

                  {/* Panel de administración */}
                  {showScaleInfo && (
                    <>
                      <div
                        className="fixed inset-0 z-[1000]"
                        onClick={() => setShowScaleInfo(false)}
                      />

                      <div className="absolute left-0 top-full mt-2 z-[1100] w-[320px] max-w-[calc(100vw-24px)] overflow-hidden rounded border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-900">

                        {/* Cabecera */}
                        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">

                          <div>
                            <h3 className="font-semibold text-gray-800 dark:text-white">
                              Balanza
                            </h3>

                            <p className="text-xs text-gray-500">
                              Administración del dispositivo
                            </p>
                          </div>

                          <FaBalanceScale className="h-5 w-5 text-gray-400" />
                        </div>

                        {/* Información */}
                        <div className="space-y-3 px-4 py-4">

                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-500">
                              Servicio lector
                            </span>

                            <span className={`text-xs font-medium ${scaleInfo?.workerRunning
                              ? "text-green-600"
                              : "text-gray-500"
                              }`}>
                              {scaleInfo?.workerRunning ? "Activo" : "Detenido"}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-3">
                            <span className="text-sm text-gray-500">
                              Puerto serial
                            </span>

                            <span className="truncate text-sm font-medium text-gray-800 dark:text-gray-200">
                              {scaleInfo?.portName ?? "Ninguno"}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-500">
                              Estado
                            </span>

                            <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                              {scaleInfo
                                ? getScaleStatusLabel(scaleInfo.status)
                                : "Consultando..."}
                            </span>
                          </div>

                        </div>

                        {/* Acciones */}
                        <div className="border-t border-gray-200 px-4 py-3 dark:border-gray-700">

                          <Button
                            variant="destructive"
                            className="w-full flex items-center gap-2"
                            disabled={!scaleInfo?.workerRunning || disconnectingScale}
                            onClick={handleDisconnectScale}
                          >
                            {disconnectingScale ? (
                              <i className="fa fa-spinner fa-spin" />
                            ) : (
                              <Unplug className="h-4 w-4" />
                            )}

                            {disconnectingScale
                              ? "Desconectando..."
                              : "Desconectar balanza"}
                          </Button>

                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Indicador de impresora */}
                <div className="relative h-full">
                  {/* Botón de impresora */}
                  <Button
                    variant="ghost"
                    onClick={() => setShowPrinterJobs(!showPrinterJobs)}
                    className="relative flex items-center gap-2 hover:bg-primary hover:text-white transition h-full rounded-none"
                  >
                    <Printer className="!w-6 !h-6" />

                    {isPrinting && (
                      <i className="fa fa-spinner fa-spin text-blue-500" />
                    )}

                    {printerJobs.length > 0 && (
                      <span className="absolute top-1 -right-1 flex items-center
                       justify-center min-w-5 h-5 px-1 rounded-full
                       bg-blue-600 text-white text-xs font-semibold">
                        {printerJobs.length}
                      </span>
                    )}
                  </Button>

                  {/* Panel de impresiones */}
                  {showPrinterJobs && (
                    <>
                      <div
                        className="fixed inset-0 z-[1000]"
                        onClick={() => setShowPrinterJobs(false)}
                      />

                      <div className="absolute right-0 top-full mt-2 z-[600] box-border w-[320px] min-w-[320px] max-w-[calc(100vw-24px)] overflow-hidden rounded border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-900">
                        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
                          <div>
                            <h3 className="font-semibold text-gray-800 dark:text-white">
                              Impresiones
                            </h3>
                            <p className="text-xs text-gray-500">
                              {printerJobs.length} trabajos registrados
                            </p>
                          </div>

                          <Printer className="w-5 h-5 text-gray-400" />
                        </div>

                        <div className="max-h-80 overflow-y-auto">
                          {printerJobs.length === 0 ? (
                            <div className="px-4 py-8 text-center">
                              <Printer className="mx-auto mb-2 h-8 w-8 text-gray-300" />
                              <p className="text-sm text-gray-500">
                                No hay impresiones.
                              </p>
                            </div>
                          ) : (
                            printerJobs.map((job) => (
                              <div
                                key={job.id}
                                className="border-b border-gray-100 px-4 py-3 last:border-0 dark:border-gray-800"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-medium
                                  text-gray-800 dark:text-gray-100">
                                      {job.message}
                                    </p>

                                    <p className="mt-1 text-xs text-gray-400">
                                      {new Date(job.timestamp).toLocaleTimeString()}
                                    </p>
                                  </div>

                                  {job.status === "queued" && (
                                    <span className="shrink-0 rounded-full bg-gray-100
                                     px-2 py-1 text-xs text-gray-600">
                                      En cola
                                    </span>
                                  )}

                                  {job.status === "printing" && (
                                    <span className="flex shrink-0 items-center gap-1
                                     rounded-full bg-blue-50 px-2 py-1
                                     text-xs text-blue-600">
                                      <i className="fa fa-spinner fa-spin" />
                                      Imprimiendo
                                    </span>
                                  )}

                                  {job.status === "completed" && (
                                    <span className="shrink-0 rounded-full bg-green-50
                                     px-2 py-1 text-xs text-green-600">
                                      Listo
                                    </span>
                                  )}

                                  {job.status === "error" && (
                                    <div className="flex items-center gap-2 shrink-0">
                                      <span className="rounded-full bg-red-50 px-2 py-1 text-xs text-red-600">
                                        Error
                                      </span>

                                      <button
                                        type="button"
                                        title="Eliminar notificación"
                                        onClick={() => dispatch(removePrinterJob({ id: job.id }))}
                                        className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </>
        )
          :
          (
            <div className="flex items-center justify-center px-4 gap-x-3">
              <img src={images.logo} alt="logo" />
              <p className="font-bold">SYSSOFT INTEGRA</p>
            </div>
          )
      }

      <div className="flex-1 flex justify-end">
        {/* Navegar al menú de navegación */}
        {add && (
          <Link
            to={`${props.match.url}/facturacion/ventas/crear`}
          >
            <Button
              variant="ghost"
              className="relative flex items-center gap-2 hover:bg-primary hover:text-white transition h-full rounded-none"
            >
              <ShoppingCart className="!w-6 !h-6" /> {!isScreen && "Nueva venta"}
            </Button>
          </Link>
        )}


        {/* Lista de notificaciones */}
        <div className="relative h-full">
          <Button
            variant="ghost"
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative flex items-center gap-2 hover:bg-primary hover:text-white transition h-full rounded-none"
          >
            <i className="fa fa-bell-o fa-sm"></i>

            {props.notificaciones.length > 0 && (
              <span className="absolute top-1 right-1 flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-blue-600 text-white text-xs font-semibold">
                {props.notificaciones.length}
              </span>
            )}
          </Button>

          {showNotifications && (
            <>
              {/* Overlay */}
              <div
                className="fixed inset-0 z-[1000]"
                onClick={() => setShowNotifications(false)}
              />

              {/* Panel de notificaciones */}
              <div className="absolute right-0 top-full mt-2 z-[1100] w-[360px] max-w-[calc(100vw-24px)] overflow-hidden rounded border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-900">

                {/* Contenido */}
                <div className="max-h-[400px] overflow-y-auto">
                  {props.notificaciones.length > 0 ? (
                    props.notificaciones.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-start gap-3 border-b border-gray-100 px-4 py-3 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300">
                          <i className="fa fa-warning"></i>
                        </span>

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-800 dark:text-white">
                            {item.titulo}
                          </p>

                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            {item.subtitulo}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-8 text-center">
                      <i className="fa fa-bell-slash-o text-2xl text-gray-400"></i>

                      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        No hay notificaciones para mostrar.
                      </p>
                    </div>
                  )}
                </div>

                {/* Footer */}
                {props.notificaciones.length > 0 && (
                  <div className="border-t border-gray-200 px-4 py-3 text-center dark:border-gray-700">
                    <Link
                      to={`${props.match.url}/notifications`}
                      onClick={() => setShowNotifications(false)}
                      className="text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                    >
                      Mostrar más a detalle
                    </Link>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Opción de perfil */}
        <div className="relative h-full">

          {/* Botón de perfil */}
          <Button
            variant="ghost"
            onClick={() => setShowProfile(!showProfile)}
            className="relative flex items-center gap-2 hover:bg-primary hover:text-white transition h-full rounded-none"
          >
            <img
              src={images.usuario}
              className="user-image"
              alt="Usuario"
            />
          </Button>

          {/* Panel de perfil */}
          {showProfile && (
            <>
              {/* Fondo para cerrar el panel */}
              <div
                className="fixed inset-0 z-[1000]"
                onClick={() => setShowProfile(false)}
              />

              <div className="absolute right-0 top-full mt-2 z-[1100] w-[320px] max-w-[calc(100vw-24px)] overflow-hidden rounded border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-900">

                {/* Cabecera */}
                <div className="flex flex-col justify-center items-center border-b border-gray-200 px-4 py-5 dark:border-gray-700">

                  <img
                    src={images.usuario}
                    className="h-16 w-16 rounded-full object-cover"
                    alt="Usuario"
                  />

                  <div className="mt-3 text-center">
                    <p className="font-semibold text-gray-800 dark:text-white">
                      {props.token.userToken.nombres + ' ' + props.token.userToken.apellidos}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      <i>{props.token.userToken.rol}</i>
                    </p>
                  </div>

                </div>

                {/* Acciones */}
                <div className="space-y-2 px-4 py-4">
                  <Button
                    className="w-full flex items-center justify-center gap-2"
                    onClick={handleCloseSucursal}
                  >
                    <i className="fa fa-sign-out fa-sm" />
                    Cerrar Sucursal
                  </Button>

                  <Button
                    variant="destructive"
                    className="w-full flex items-center justify-center gap-2"
                    onClick={handleSignIn}
                  >
                    <i className="fa fa-window-close fa-sm" />
                    Cerrar Sesión
                  </Button>
                </div>

              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

Menu.propTypes = {
  history: PropTypes.shape({
    push: PropTypes.func,
  }),
  signOut: PropTypes.func,

  clearSucursal: PropTypes.func,
  clearNoticacion: PropTypes.func,

  projectClose: PropTypes.func,
  onToggleSidebar: PropTypes.func,
  notificaciones: PropTypes.array,
  match: PropTypes.shape({
    url: PropTypes.string,
  }),
  token: PropTypes.shape({
    userToken: PropTypes.shape({
      nombres: PropTypes.string,
      apellidos: PropTypes.string,
      rol: PropTypes.string,
      menus: PropTypes.array,
    }),
  }),
};

export default Menu;
