import { createSlice } from "@reduxjs/toolkit";
import { projectClose, signOut } from "./principalSlice";

const initialState = {
    lista: {
        data: null,
        paginacion: null,
    },
    ventaCrear: {
        state: null,
        local: null,
    },
    ventaCrearClasico: {
        state: null,
        local: null,
    },
};

const ventasSlice = createSlice({
    name: "ventas",
    initialState,
    reducers: {
        setListaVentaData: (state, action) => {
            state.lista.data = action.payload;
        },
        setListaVentaPaginacion: (state, action) => {
            state.lista.paginacion = action.payload;
        },

        setVentaCrear: (state, action) => {
            state.ventaCrear = {
                ...state.ventaCrear,
                ...action.payload,
            };
        },
        setVentaCrearClasico: (state, action) => {
            state.ventaCrearClasico = {
                ...state.ventaCrearClasico,
                ...action.payload,
            };
        },
    },
    extraReducers: (builder) => {
        builder.addCase(signOut, () => initialState);
        builder.addCase(projectClose, () => initialState);
    },
});

export const {
    setListaVentaData,
    setListaVentaPaginacion,
    setVentaCrear,
    setVentaCrearClasico,
} = ventasSlice.actions;
export default ventasSlice.reducer;