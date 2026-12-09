

import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import PrinterPlugin, {
  PrinterInfo,
  PrintCommand,
  PrinterStatus,
} from "@/model/class/plugin-printer-escpos";

interface PrintJob {
  id: string;
  status: PrinterStatus;
  message: string;
  timestamp: number;
  completedAt?: number;
}

interface PrintPayload {
  printerInfo: PrinterInfo;
  prepareCommands: () => Promise<PrintCommand[]>;
}

interface PrintError {
  id: string;
  message: string;
}

export const printAsync = createAsyncThunk<
  { id: string },
  PrintPayload,
  { rejectValue: PrintError }
>(
  "printer/print",
  async ({ printerInfo, prepareCommands }, { requestId, rejectWithValue }) => {
    try {
      // Ejecuta el proceso que envía el componente.
      const commands = await prepareCommands();

      // Envía el trabajo a Rust.
      await PrinterPlugin.printJob(
        requestId,
        printerInfo,
        commands
      );

      return { id: requestId };
    } catch (error) {
      return rejectWithValue({
        id: requestId,
        message: (error as Error).message || "Error el enviar impresión.",
      });
    }
  }
);

const printerSlice = createSlice({
  name: "printer",

  initialState: {
    jobs: [] as PrintJob[],
  },

  reducers: {
    updatePrinterJob: (
      state,
      action: PayloadAction<{
        id: string;
        status: PrinterStatus;
        message: string;
      }>
    ) => {
      const job = state.jobs.find(
        item => item.id === action.payload.id
      );

      if (job) {
        job.status = action.payload.status;
        job.message = action.payload.message;

        if (action.payload.status === "completed") {
          job.completedAt = Date.now();
        } else {
          job.completedAt = undefined;
        }
      }
    },

    removePrinterJob: (state, action: PayloadAction<{ id: string }>) => {
      state.jobs = state.jobs.filter(
        job => job.id !== action.payload.id
      );
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(printAsync.pending, (state, action) => {

        const jobId = action.meta.requestId;

        state.jobs.push({
          id: jobId,
          status: "queued",
          message: "Trabajo agregado a la cola",
          timestamp: Date.now()
        });
      })
      .addCase(printAsync.fulfilled, (state, action) => {
        // Rust aceptó el trabajo.
        // No significa que terminó de imprimir.

        console.log("fulfilled")
      })

      .addCase(printAsync.rejected, (state, action) => {
        const job = state.jobs.find(
          item => item.id === action.meta.requestId
        );

        if (job) {
          job.status = "error";
          job.message =
            action.payload?.message ||
            action.error.message ||
            "Error al preparar la impresión.";
        }
      });
  },
});

export const { updatePrinterJob, removePrinterJob } = printerSlice.actions;

export default printerSlice.reducer;
