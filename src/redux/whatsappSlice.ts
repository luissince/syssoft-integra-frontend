
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { sendDocumentWhatsApp, sendTextWhatsApp } from '@/network/rest/api-client';

interface SendWhatsAppPayload {
  type: 'whatsapp';
  payload: {
    to: string;
    message: string;
    type: 'text' | 'pdf';
    url?: string;
    filename?: string;
    caption?: string;
  }
}

interface WhatsAppJob {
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
export const whatsAppAsync = createAsyncThunk<
  { message: string },
  SendWhatsAppPayload,
  { rejectValue: { message: string } }
>(
  'whatsapp/whatsAppAsync',
  async (arg, thunkAPI) => {
    const { to, message, type, url, filename, caption } = arg.payload;

    let response = null;

    if (type === 'text') {
      response = await sendTextWhatsApp({
        to,
        message,
      });
    } else {
      if (!url || !filename) {
        return thunkAPI.rejectWithValue({
          message: 'La URL y el nombre del PDF son obligatorios.',
        });
      }

      response = await sendDocumentWhatsApp({
        to,
        url,
        filename,
        caption: caption ?? message,
      });
    }

    if (!response.success) {
      return thunkAPI.rejectWithValue({
        message: response.message || 'No se pudo enviar el mensaje.',
      });
    }

    return {
      message: response.message || 'Mensaje enviado correctamente.',
    };
  },
);

const whatsappSlice = createSlice({
  name: 'whatsapp',
  initialState: {
    jobs: [] as WhatsAppJob[],
  },
  reducers: {
    removeWhatsAppMessage: (state, action) => {
      state.jobs = state.jobs.filter(
        (item) => item.id !== action.payload,
      );
    },

    clearWhatsAppMessages: (state) => {
      state.jobs = [];
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(whatsAppAsync.pending, (state, action) => {
        const jobId = action.meta.requestId;

        state.jobs.push({
          id: jobId,
          status: "pending",
          message: "Iniciando envio...",
          timestamp: Date.now()
        });
      })

      .addCase(whatsAppAsync.fulfilled, (state, action) => {
        const jobId = action.meta.requestId;
        const { message } = action.payload

        const job = state.jobs.find((d) => d.id === jobId);

        if (job) {
          job.status = "success";
          job.message = message;
        }
      })

      .addCase(whatsAppAsync.rejected, (state, action) => {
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
  removeWhatsAppMessage,
  clearWhatsAppMessages,
} = whatsappSlice.actions;

export default whatsappSlice.reducer;
