export default interface DispositivoInterface {
    idDispositivo?: number;
    idTipoDispositivo: number;
    nombre: string;
    configuracion: string;
    estado?: number;
    fecha?: string;
    hora?: string;
    idUsuario?: string;
}
