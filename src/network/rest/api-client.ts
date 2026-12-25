import ErrorResponse from '@/model/class/error-response';
import Resolve, { ResolveResponse } from '@/model/class/resolve';
import SuccessResponse from '@/model/class/response';
import AlmacenInterface from '@/model/ts/interface/almacen.interface';
import SucursalInterface from '@/model/ts/interface/sucursal.interface';
import DashboardInterface from '@/model/ts/interface/dashboard.interface';
import axios, { AxiosRequestConfig } from 'axios';
import WebInterface from '@/model/ts/interface/web.interface';
import { DniInterface, RucInterface } from '@/model/ts/interface/dniruc.interface';
import PlazoInterface from '@/model/ts/interface/plazo.interface';
import DispositivoInterface from '@/model/ts/interface/dispositivo.interface';
import { invoke, isTauri } from "@tauri-apps/api/core";
import { currentDate, currentTime } from '@/helper/utils.helper';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_APP_BACK_END,
  timeout: 50000,
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    'X-App': 'admin-react',
    // 'X-Version': import.meta.env.VITE_APP_VERSION,
  },
});

apiClient.interceptors.request.use((config) => {
  const data = JSON.parse(window.localStorage.getItem('login'));
  if (data !== null) {
    config.headers.Authorization = 'Bearer ' + data.token;
  }
  return config;
});


/*
|--------------------------------------------------------------------------
| ENDPOINTS DE PROGRESO DE DESCARGA
|--------------------------------------------------------------------------
*/

export async function downloadProgress(
  request: AxiosRequestConfig,
  signal: AbortSignal,
  onProgress?: (progress: {
    progress?: number;
    received: number;
    total: number;
  }) => void
) {

  const response = await apiClient.request({
    ...request,

    signal,
    responseType: 'blob',

    onDownloadProgress: (event) => {
      const total = event.total ?? 0;

      onProgress?.({
        progress: total
          ? Math.round((event.loaded / total) * 100)
          : undefined,
        received: event.loaded,
        total,
      });
    },
  });

  return response;
}

/*
|--------------------------------------------------------------------------
| ENDPOINTS DE DASHBOARD
|--------------------------------------------------------------------------
*/

export async function dashboardInit(params: Record<string, any>, signal: AbortSignal): Promise<SuccessResponse | ErrorResponse> {
  return await Resolve.create<DashboardInterface>(
    apiClient.get('/api/dashboard/init', {
      params: params,
      signal: signal,
    }),
  );
}

/*
|--------------------------------------------------------------------------
| ENDPOINTS DE SUCURSAL
|--------------------------------------------------------------------------
*/

export async function comboSucursal(signal: AbortSignal): Promise<ResolveResponse<SucursalInterface[]>> {
  return await Resolve.safe<SucursalInterface[]>(
    apiClient.get('/api/sucursal/combo', {
      signal: signal,
    }),
  );
}

/*
|--------------------------------------------------------------------------
| ENDPOINTS DE ALMACEN
|--------------------------------------------------------------------------
*/

export async function comboAlmacen(params, signal: AbortSignal): Promise<ResolveResponse<AlmacenInterface[]>> {
  return await Resolve.safe(
    apiClient.get('/api/almacen/combo', {
      params: params,
      signal: signal,
    }),
  );
}

/*
|--------------------------------------------------------------------------
| ENDPOINTS DE WEB
|--------------------------------------------------------------------------
*/

export async function processWeb(body, signal: AbortSignal): Promise<ResolveResponse<string>> {
  return await Resolve.safe(
    apiClient.post('/api/web/', body, {
      signal
    }),
  );
}

export async function getIdWeb(signal: AbortSignal): Promise<ResolveResponse<WebInterface>> {
  return await Resolve.safe(
    apiClient.get(`/api/web`, {
      signal
    }),
  );
}

/*
|--------------------------------------------------------------------------
| ENDPOINTS DE DNI/RUC
|--------------------------------------------------------------------------
*/
export async function getDni(documento: string, signal: AbortSignal = null): Promise<ResolveResponse<DniInterface>> {
  return await Resolve.safe(
    apiClient.get(`/api/dniruc/dni/${documento}`, {
      signal
    }),
  );
}

export async function getRuc(documento: string, signal: AbortSignal = null): Promise<ResolveResponse<RucInterface>> {
  return await Resolve.safe(
    apiClient.get(`/api/dniruc/ruc/${documento}`, {
      signal
    }),
  );
}

/*
|--------------------------------------------------------------------------
| ENDPOINTS DE PLAZO
|--------------------------------------------------------------------------
*/
export async function comboPlazo(signal: AbortSignal): Promise<ResolveResponse<PlazoInterface[]>> {
  return await Resolve.safe<PlazoInterface[]>(
    apiClient.get("/api/plazo/combo", {
      signal: signal,
    }),
  );
}

/*
|--------------------------------------------------------------------------
| ENDPOINTS DE WHATSAPP
|--------------------------------------------------------------------------
*/

export async function createSessionWhatsApp(signal = null): Promise<ResolveResponse<string>> {
  return await Resolve.safe(
    apiClient.post("/api/ycloud/sessions", {
      signal
    }),
  );
}

export async function deleteSessionWhatsApp(signal = null): Promise<ResolveResponse<string>> {
  return await Resolve.safe(
    apiClient.delete("/api/ycloud/sessions", {
      signal
    }),
  );
}

export async function getQrWhatsApp(signal = null): Promise<ResolveResponse<any>> {
  return await Resolve.safe(
    apiClient.get("/api/ycloud/qr", {
      signal
    }),
  );
}

export async function statusWhatsApp(signal = null): Promise<ResolveResponse<any>> {
  return await Resolve.safe(
    apiClient.get("/api/ycloud/status", {
      signal
    }),
  );
}

export async function restartWhatsApp(signal = null): Promise<ResolveResponse<any>> {
  return await Resolve.safe(
    apiClient.post("/api/ycloud/restart", {
      signal
    }),
  );
}

export async function logoutWhatsApp(signal = null): Promise<ResolveResponse<any>> {
  return await Resolve.safe(
    apiClient.post("/api/ycloud/logout", {
      signal
    }),
  );
}

export async function sendTextWhatsApp(body: { to: string, message: string }, signal = null): Promise<ResolveResponse<string>> {
  return await Resolve.safe(
    apiClient.post("/api/ycloud/text", body, {
      signal
    }),
  );
}

export async function sendDocumentWhatsApp(body: { to: string, url: string, filename: string, caption: string }, signal = null): Promise<ResolveResponse<string>> {
  return await Resolve.safe(
    apiClient.post("/api/ycloud/document", body, {
      signal
    }),
  );
}

/*
|--------------------------------------------------------------------------
| ENDPOINTS DE VENTA
|--------------------------------------------------------------------------
*/

type DocumentParams = {
  idVenta: string;
  type?: "document" | "preview";
  size: "A4" | "80mm" | "58mm";
  outputType?: "pdf" | "jpeg" | "png" | "html";
  params?: Record<string, string>;
};

function pdfVentaUrl({
  idVenta,
  type = "document",
  size,
  outputType = "pdf",
}: DocumentParams) {
  const url = `/api/factura/pdf/${type}/${idVenta}/${size}/${outputType}`;

  return `${apiClient.getUri()}${url}`;
}

// Siempre devuelve una URL
export function getUrlPdfVenta(options: DocumentParams) {
  return pdfVentaUrl(options);
}

// Siempre devuelve el documento
export async function getBlobPdfVenta({
  params = {},
  ...options
}: DocumentParams) {
  const url = pdfVentaUrl(options);

  return await Resolve.safe(
    apiClient.get(url, {
      params,
      responseType: "arraybuffer",
    })
  );
}

// Siempre devuelve un html
export function getHtmlPdfVenta({
  ...options
}: DocumentParams) {
  return pdfVentaUrl({
    ...options,
    outputType: "html",
  });
}

/*
|--------------------------------------------------------------------------
| ENDPOINTS DE DISPOTIVO
|--------------------------------------------------------------------------
*/

export async function getDispositivoByTipo(idTipoDispositivo: number, signal: AbortSignal = null) {
  // Aplicación web: continúa utilizando Express y MySQL.
  if (!isTauri()) {
    return await Resolve.safe<DispositivoInterface>(
      apiClient.get(`/api/dispositivo/${idTipoDispositivo}`, {
        signal
      }),
    );
  }

  // Aplicación Tauri: consulta SQLite local.
  try {
    const result = await invoke<{ rows: DispositivoInterface[], rowsAffected: number }>("sqlite_execute_raw", {
      sql: `
      SELECT
            id AS idDispositivo,
            id_tipo_dispositivo AS idTipoDispositivo,
            nombre,
            configuracion,
            estado
        FROM 
          dispositivo
        WHERE 
          id_tipo_dispositivo = ?
        LIMIT 
          1`,
      params: [idTipoDispositivo]
    });

    return {
      success: true,
      data: result.rows[0] ?? null,
      status: 200
    };

  } catch (error) {
    return {
      success: false,
      type: "LOCAL_ERROR",
      message: String(error),
      status: 500
    };
  }
}

export async function saveDispostivo(body: DispositivoInterface, signal: AbortSignal = null): Promise<ResolveResponse<string>> {
  // Aplicación web: continúa utilizando Express y MySQL.
  if (!isTauri()) {
    return await Resolve.safe(
      apiClient.post('/api/dispositivo/', body, {
        signal
      }),
    );
  }

  // Aplicación Tauri: consulta SQLite local.
  try {
    const result = await invoke<any>("sqlite_execute_raw", {
      sql: `
        INSERT INTO dispositivo (
            id_tipo_dispositivo,
            nombre,
            configuracion,
            estado,
            fecha,
            hora
        )
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(id_tipo_dispositivo)
        DO UPDATE SET
            nombre = excluded.nombre,
            configuracion = excluded.configuracion,
            estado = excluded.estado,
            fecha = excluded.fecha,
            hora = excluded.hora
    `,
      params: [
        body.idTipoDispositivo,
        body.nombre,
        body.configuracion,
        body.estado ?? 1,
        currentDate(),
        currentTime()
      ]
    });

    return {
      success: true,
      data: "Configuración guardada correctamente",
      status: 200
    };
  } catch (error) {
    return {
      success: false,
      type: "LOCAL_ERROR",
      message: String(error),
      status: 500
    };
  }
}
