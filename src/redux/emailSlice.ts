import { sendEmailSunat } from '@/network/rest/principal.network';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export interface EmailPayload {
  to: {
    address: string;
    name?: string;
  };
  subject: string;
  html: string;
  attachments?: {
    filename: string;
    href: string;
    contentType?: string;
  }[];
}

interface EmailAsyncPayload {
  id: number;
  payload: EmailPayload;
}

interface EmailJob {
  id: string;
  status: 'pending' | 'success' | 'error';
  message: string;
  timestamp: number;
}

export const emailAsync = createAsyncThunk<{ message: string, }, EmailAsyncPayload, { rejectValue: { message: string } }>(
  'emails/emailAsync',
  async (arg, thunkAPI) => {
    try {
      const { payload } = arg;
      const result = await sendEmailSunat(payload);

      if (!result.success) {
        return thunkAPI.rejectWithValue({
          message: result.message ?? 'Error al enviar el correo',
        });
      }

      return {
        message: result.message ?? 'Correo enviado correctamente',
      };

    } catch (error) {
      return thunkAPI.rejectWithValue({
        message: (error as Error).message ?? 'Error desconocido',
      });
    }
  }
);

const emailSlice = createSlice({
  name: 'email',
  initialState: {
    jobs: [] as EmailJob[],
  },
  reducers: {
    removeJob: (state, action) => {
      state.jobs = state.jobs.filter(
        job => job.id !== action.payload.id
      );
    },
  },
  extraReducers: builder => {
    builder
      .addCase(emailAsync.pending, (state, action) => {
        const jobId = action.meta.requestId;

        state.jobs.push({
          id: jobId,
          status: "pending",
          message: "Enviando correo...",
          timestamp: Date.now()
        });
      })
      .addCase(emailAsync.fulfilled, (state, action) => {
        const jobId = action.meta.requestId;
        const { message } = action.payload

        const job = state.jobs.find((d) => d.id === jobId);

        if (job) {
          job.status = "success";
          job.message = message;
        }
      })
      .addCase(emailAsync.rejected, (state, action) => {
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

export const { removeJob } = emailSlice.actions;
export default emailSlice.reducer;