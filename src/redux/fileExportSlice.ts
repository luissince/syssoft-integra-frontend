
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { saveBlob } from '../helper/utils.helper';

interface ExportFileAsyncPayload {
  type: 'export';
  payload: {
    fileName: string;
    content: string | Blob;
    mimeType?: string;
  };
}

interface ExportJob {
  id: string;
  status: 'pending' | 'success' | 'error';
  message: string;
  timestamp: number;
}

export const exportFileAsync = createAsyncThunk<
  { message: string },
  ExportFileAsyncPayload,
  { rejectValue: { message: string } }
>(
  'fileExport/exportFile',
  async (arg, thunkAPI) => {
    const { fileName, content, mimeType } = arg.payload;

    try {
      const blob = content instanceof Blob
        ? content
        : new Blob([content], {
            type: mimeType || 'application/octet-stream',
          });

      saveBlob(blob, fileName);

      return {
        message: `Archivo ${fileName} exportado correctamente`,
      };
    } catch (error) {
      return thunkAPI.rejectWithValue({
        message: error instanceof Error
          ? error.message
          : 'Error exportando archivo',
      });
    }
  }
);

const fileExportSlice = createSlice({
  name: 'fileExport',
  initialState: {
    jobs: [] as ExportJob[],
  },
  reducers: {
    removeExport: (state, action) => {
      state.jobs = state.jobs.filter(
        (job) => job.id !== action.payload.id,
      );
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(exportFileAsync.pending, (state, action) => {
        state.jobs.push({
          id: action.meta.requestId,
          status: 'pending',
          message: 'Preparando archivo...',
          timestamp: Date.now(),
        });
      })

      .addCase(exportFileAsync.fulfilled, (state, action) => {
        const job = state.jobs.find(
          (item) => item.id === action.meta.requestId,
        );

        if (job) {
          job.status = 'success';
          job.message = action.payload.message;
        }
      })

      .addCase(exportFileAsync.rejected, (state, action) => {
        const job = state.jobs.find(
          (item) => item.id === action.meta.requestId,
        );

        if (job) {
          job.status = 'error';
          job.message = action.payload?.message || 'Error exportando archivo';
        }
      });
  },
});

export const { removeExport } = fileExportSlice.actions;

export default fileExportSlice.reducer;
