import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { projectClose, signOut } from "./principalSlice";
import { filtrarProductoVenta, setPreferidoProducto } from "@/network/rest/principal.network";
import SuccessReponse from '@/model/class/response';

export const productoPreferidoAsync = createAsyncThunk(
    'productos/productoPreferido',
    async (data: {
        producto: {
            idProducto: number;
            preferido: boolean;
        };
        params: any;
    }) => {
        await setPreferidoProducto({
            preferido: data.producto.preferido,
            idProducto: data.producto.idProducto,
        });

        const response = await filtrarProductoVenta(data.params);
        if (response instanceof SuccessReponse) {
            return response.data.result;
        }

        throw new Error('Hubo un error al obtener los productos preferidos');
    },
);

const initialState = {
    preferidos: [],
};

const productosSlice = createSlice({
    name: "productos",
    initialState,
    reducers: {
        setProductosPreferidos: (state, action) => {
            state.preferidos = action.payload;
        },
    },
    extraReducers: (builder) => {
        builder.addCase(productoPreferidoAsync.fulfilled, (state, action) => {
            state.preferidos = action.payload;
        });
        builder.addCase(signOut, () => initialState);
        builder.addCase(projectClose, () => initialState);
    },
});

export const {
    setProductosPreferidos
} = productosSlice.actions;
export default productosSlice.reducer;