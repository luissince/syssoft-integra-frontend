import axios from "axios";
import { RESPOSE, REQUEST, ERROR, CANCELED } from '../types/types';

interface HttpErrorResponse {
  response?: {
    data: any;
    status: number;
    statusText: string;
  };
  code?: string;
  request?: any;
  message?: string;
  status?: number;
}

class ErrorResponse {
  type: string = '';
  message: string = '';
  body: string = '';
  status: number = 400;

  constructor(error: HttpErrorResponse) {
    this.init(error);
  }

  private init(error: HttpErrorResponse): void {
    console.log()

    if (error.status === 404) {
      this.type = REQUEST;
      this.message = error.message || error.response.statusText;
      this.status = error.status || error.response!.status;
      return;
    }

    if (error.response && error.response.data instanceof Blob) {
      const reader = new FileReader();
      reader.onload = () => {
        this.type = RESPOSE;
        this.status = error.response!.status;
        this.message = reader.result as string;
        this.body = (error.response!.data as any).body || '';
      };
      reader.readAsText(error.response.data);
      return;
    }

    if (error.response) {
      this.type = RESPOSE;
      this.status = error.response.status;
      this.message =
        error.response.data?.message ?? String(error.response.data);
      this.body = error.response.data?.body ?? '';

      return;
    }
    
    if (error.request) {
      this.type = REQUEST;
      this.message = 'No se pudo obtener la respuesta del servidor.';

      return;
    }

    if (error.message === 'canceled') {
      this.type = CANCELED;
      this.message = 'Se canceló la solicitud al servidor.';
      return;
    }

    if (axios.isCancel(error) || error.code === "ERR_CANCELED") {
      this.type = CANCELED;
      this.message = 'Se canceló la solicitud al servidor.';
      return;
    }

    this.type = ERROR;
    this.message =
      error.message ||
      'Algo salió mal, intente en un par de minutos.';
  }

  getMessage(): string {
    return this.message;
  }

  getType(): string {
    return this.type;
  }

  getStatus(): number {
    return this.status;
  }

  getBody(): any {
    return this.body;
  }
}

export default ErrorResponse;
