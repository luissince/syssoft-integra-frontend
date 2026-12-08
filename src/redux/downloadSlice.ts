import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getFileNameFromContentDisposition, saveBlob } from '../helper/utils.helper';
import { downloadProgress } from '@/network/rest/api-client';
import axios from 'axios';
import ErrorResponse from '@/model/class/error-response';

interface DownloadFileAsyncPayload {
  type: 'download';
  payload: {
    fileName?: string;
    method: 'GET' | 'POST' | 'PUT' | 'DELETE';
    url: string;
    data?: any;
    headers?: Record<string, string>;
  };
}

interface DownloadJob {
  id: string;
  status: 'pending' | 'success' | 'error';
  message: string,
  timestamp: number;
}

/**
 * createAsyncThunk<Returned, ThunkArg, ThunkApiConfig>()
 * 
 * Returned: tipo de dato que devuelve return cuando termina correctamente.
 * ThunkArg: tipo de argumento que recibe el thunk.
 * ThunkApiConfig: configuración de thunkAPI, incluyendo el tipo de error de rejectWithValue.
 */
export const downloadFileAsync = createAsyncThunk<{ message: string }, DownloadFileAsyncPayload, { rejectValue: { message: string } }>(
  'downloads/downloadFile', async (arg, thunkAPI) => {

    const { fileName, method, url, data, headers } = arg.payload;

    try {
      const request = {
        method,
        url,
        data,
        headers,
      };

      const response = await downloadProgress(request, thunkAPI.signal);

      const fileNameDownload = getFileNameFromContentDisposition(response.headers['content-disposition']) ?? fileName;

      saveBlob(response.data, fileNameDownload);

      return {
        message: `Archivo ${fileNameDownload} descargado correctamente`,
      };
    } catch (error) {
      let message = error.message || 'Error descargando archivo';

      if (axios.isAxiosError(error)) {
        const errorResponse = new ErrorResponse(error);
        message = errorResponse.getMessage();
      }

      return thunkAPI.rejectWithValue({
        message: message,
      });
    }
  });

const downloadSlice = createSlice({
  name: 'downloads',
  initialState: {
    jobs: [] as DownloadJob[],
  },
  reducers: {   
    removeDownload: (state, action) => {
      state.jobs = state.jobs.filter(
        (d) => d.id !== action.payload.id,
      );
    },
  },
  extraReducers: (builder) => {
    builder
      // Cuando empieza la descarga
      .addCase(downloadFileAsync.pending, (state, action) => {
        const jobId = action.meta.requestId;

        state.jobs.push({
          id: jobId,
          status: "pending",
          message: "Iniciando descarga...",
          timestamp: Date.now()
        });
      })
      // Cuando termina la descarga
      .addCase(downloadFileAsync.fulfilled, (state, action) => {
        const jobId = action.meta.requestId;
        const { message } = action.payload

        const job = state.jobs.find((d) => d.id === jobId);

        if (job) {
          job.status = "success";
          job.message = message;
        }
      })
      // Si falla la descarga
      .addCase(downloadFileAsync.rejected, (state, action) => {
        const jobId = action.meta.requestId;
        const { message } = action.payload

        const job = state.jobs.find((d) => d.id === jobId);

        if (job) {
          job.status = "error";
          job.message = message;
        }
      });
  },
});

export const {
  removeDownload,
} = downloadSlice.actions;

export default downloadSlice.reducer;
