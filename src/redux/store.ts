import { configureStore } from '@reduxjs/toolkit';
import principalReduce from './principalSlice';
import noticacionReducer from './noticacionSlice';
import predeterminadoReducer from './predeterminadoSlice';
import downloadReducer from './downloadSlice';
import fileExportReducer from './fileExportSlice';
import printerReducer from './printer.slice';
import whatsappReducer from './whatsappSlice';
import emailReducer from './emailSlice';
import ventasReducer from './ventasSlice';
import productosReducer from './productosSlice';
import { combineReducers } from '@reduxjs/toolkit';

const reducer = combineReducers({
  notification: noticacionReducer,
  predeterminado: predeterminadoReducer,
  principal: principalReduce,
  download: downloadReducer,
  fileExport: fileExportReducer,
  printer: printerReducer,
  whatsapp: whatsappReducer,
  email: emailReducer,

  ventas: ventasReducer,
  productos: productosReducer,
});

const store = configureStore({
  reducer: reducer,
  devTools: import.meta.env.VITE_APP_ENV === 'development',
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export default store;
