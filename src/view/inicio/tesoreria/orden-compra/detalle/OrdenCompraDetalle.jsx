import ContainerWrapper from '../../../../../components/Container';
import CustomComponent from '@/components/CustomComponent';
import {
  calculateTax,
  calculateTaxBruto,
  formatNumberWithZeros,
  formatTime,
  isText,
  formatCurrency,
  rounded,
} from '../../../../../helper/utils.helper';
import { CANCELED } from '../../../../../model/types/types';
import {
  detailOrdenCompra,
  pdfOrdenCompra,
} from '../../../../../network/rest/principal.network';
import Row from '../../../../../components/Row';
import Column from '../../../../../components/Column';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableResponsive,
  TableRow,
  TableTitle,
} from '../../../../../components/Table';
import Title from '../../../../../components/Title';
import { SpinnerView } from '../../../../../components/Spinner';
import Button from '../../../../../components/Button';
import PropTypes from 'prop-types';
import pdfVisualizer from 'pdf-visualizer';
import Image from '../../../../../components/Image';
import { images } from '../../../../../helper';
import { alertKit } from 'alert-kit';
import { ModalSendWhatsApp } from '@/components/MultiModal';
import { connect } from 'react-redux';
import { whatsAppAsync } from '@/redux/whatsappSlice';
import React from 'react';
import { CircleCheck, CircleX, Printer } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Componente que representa una funcionalidad específica.
 * @extends CustomComponent
 */
class OrdenCompraDetalle extends CustomComponent {
  constructor(props) {
    super(props);

    this.state = {
      loading: true,
      msgLoading: 'Cargando datos...',

      idOrdenCompra: '',
      cabecera: null,
      detalles: [],

      // Atributos del modal whatsapp
      isOpenSendWhatsapp: false,
    };

    this.abortControllerView = new AbortController();
  }

  /*
  |--------------------------------------------------------------------------
  | Método de cliclo de vida
  |--------------------------------------------------------------------------
  |
  | El ciclo de vida de un componente en React consta de varios métodos que se ejecutan en diferentes momentos durante la vida útil
  | del componente. Estos métodos proporcionan puntos de entrada para realizar acciones específicas en cada etapa del ciclo de vida,
  | como inicializar el estado, montar el componente, actualizar el estado y desmontar el componente. Estos métodos permiten a los
  | desarrolladores controlar y realizar acciones específicas en respuesta a eventos de ciclo de vida, como la creación, actualización
  | o eliminación del componente. Entender y utilizar el ciclo de vida de React es fundamental para implementar correctamente la lógica
  | de la aplicación y optimizar el rendimiento del componente.
  |
  */

  async componentDidMount() {
    const url = this.props.location.search;
    const idOrdenCompra = new URLSearchParams(url).get('idOrdenCompra');

    if (isText(idOrdenCompra)) {
      this.loadingData(idOrdenCompra);
    } else {
      this.goBackView();
    }
  }

  componentWillUnmount() {
    this.abortControllerView.abort();
  }

  /*
  |--------------------------------------------------------------------------
  | Métodos de acción
  |--------------------------------------------------------------------------
  |
  | Carga los datos iniciales necesarios para inicializar el componente. Este método se utiliza típicamente
  | para obtener datos desde un servicio externo, como una API o una base de datos, y actualizar el estado del
  | componente en consecuencia. El método loadingData puede ser responsable de realizar peticiones asíncronas
  | para obtener los datos iniciales y luego actualizar el estado del componente una vez que los datos han sido
  | recuperados. La función loadingData puede ser invocada en el montaje inicial del componente para asegurarse
  | de que los datos requeridos estén disponibles antes de renderizar el componente en la interfaz de usuario.
  |
  */

  async loadingData(idOrdenCompra) {
    const params = {
      idOrdenCompra: idOrdenCompra,
    };

    const { success, data, message, type } = await detailOrdenCompra(
      params,
      this.abortControllerView.signal,
    );

    if (!success) {
      if (type === CANCELED) return;

      alertKit.warning({
        title: 'Orden de Compra',
        message: message,
      }, () => {
        this.goBackView();
      });
      return;
    }

    this.setState({
      idOrdenCompra: idOrdenCompra,
      cabecera: data.cabecera,
      detalles: data.detalles,
      loading: false,
    });
  }

  goBackView = () => {
    this.props.history.goBack();
  };

  /*
  |--------------------------------------------------------------------------
  | Método de eventos
  |--------------------------------------------------------------------------
  |
  | El método handle es una convención utilizada para denominar funciones que manejan eventos específicos
  | en los componentes de React. Estas funciones se utilizan comúnmente para realizar tareas o actualizaciones
  | en el estado del componente cuando ocurre un evento determinado, como hacer clic en un botón, cambiar el valor
  | de un campo de entrada, o cualquier otra interacción del usuario. Los métodos handle suelen recibir el evento
  | como parámetro y se encargan de realizar las operaciones necesarias en función de la lógica de la aplicación.
  | Por ejemplo, un método handle para un evento de clic puede actualizar el estado del componente o llamar a
  | otra función específica de la lógica de negocio. La convención de nombres handle suele combinarse con un prefijo
  | que describe el tipo de evento que maneja, como handleInputChange, handleClick, handleSubmission, entre otros. 
  |
  */

  //------------------------------------------------------------------------------------------
  // Procesos impresión
  //------------------------------------------------------------------------------------------

  handlePrintPdf = async (type, size) => {
    await pdfVisualizer.init({
      url: pdfOrdenCompra(this.state.idOrdenCompra, type, size),
      title: 'Orden de Compra',
      titlePageNumber: 'Página',
      titleLoading: 'Cargando...',
    });
  };

  //------------------------------------------------------------------------------------------
  // Modal de enviar WhatsApp
  //------------------------------------------------------------------------------------------

  handleOpenSendWhatsapp = () => {
    this.setState({ isOpenSendWhatsapp: true });
  };

  handleProcessSendWhatsapp = async (
    params,
    callback,
  ) => {
    const payload = {
      id: crypto.randomUUID(),
      to: params.phone,
      name: params.name,
      message: params.message,
      type: params.type,
    };

    if (params.type === 'pdf') {
      const { idOrdenCompra, cabecera } = this.state;

      if (!cabecera) {
        alertKit.warning({
          title: 'Compra',
          message: 'No se pudo enviar el documento.',
        });
        return;
      }

      payload.url =
        params.pdfType === 'list'
          ? pdfOrdenCompra(idOrdenCompra, 'preview', 'A4')
          : pdfOrdenCompra(idOrdenCompra, 'document', params.pdfType);

      payload.filename =
        `COMPRA ${cabecera.serie}-${cabecera.numeracion} - ${cabecera.informacion}.pdf`;

      payload.caption = params.message;
    }

    this.props.whatsAppAsync(payload);

    await callback?.();
  };

  handleCloseSendWhatsapp = () => {
    this.setState({ isOpenSendWhatsapp: false });
  };

  /*
  |--------------------------------------------------------------------------
  | Método de renderización
  |--------------------------------------------------------------------------
  |
  | El método render() es esencial en los componentes de React y se encarga de determinar
  | qué debe mostrarse en la interfaz de usuario basado en el estado y las propiedades actuales
  | del componente. Este método devuelve un elemento React que describe lo que debe renderizarse
  | en la interfaz de usuario. La salida del método render() puede incluir otros componentes
  | de React, elementos HTML o una combinación de ambos. Es importante que el método render()
  | sea una función pura, es decir, no debe modificar el estado del componente ni interactuar
  | directamente con el DOM. En su lugar, debe basarse únicamente en los props y el estado
  | actuales del componente para determinar lo que se mostrará.
  |
   */

  renderCabecera() {
    const { loading, cabecera, detalles } = this.state;

    if (loading) return null;

    return (
      <div className="mb-8 bg-white overflow-hidden">
        <h2 className="text-lg font-semibold text-gray-800">Cabecera</h2>
        <div className="divide-y divide-gray-100">
          {[
            {
              label: 'Fecha y Hora', value: () => {
                return cabecera.fecha + ' ' + formatTime(cabecera.hora);
              }
            },
            {
              label: 'Comprobante', value: () => {
                return cabecera.comprobante + '  ' + cabecera.serie + '-' + formatNumberWithZeros(cabecera.numeracion);
              }
            },
            {
              label: 'Cliente', value: () => {
                return cabecera.documento + ' - ' + cabecera.informacion;
              }
            },
            { label: 'N° de celular', value: () => cabecera.celular },
            { label: 'Correo electrónico', value: () => cabecera.email },


            { label: 'Tipo', value: () => cabecera.formaPago },

            {
              label: 'Estado', value: () => {
                return (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1",
                      "font-medium",
                      cabecera.estado === 1 && "text-green-700",
                      cabecera.estado === 0 && "text-red-700",
                    )}
                  >
                    {cabecera.estado === 1 ? (
                      <>
                        <CircleCheck className="w-4 h-4" />
                        Activo
                      </>
                    ) : (
                      <>
                        <CircleX className="w-4 h-4" />
                        Anulado
                      </>
                    )}
                  </span>
                );
              }
            },

            { label: 'Observación', value: () => cabecera.observacion },
            { label: 'Nota', value: () => cabecera.nota },

            { label: 'Usuario', value: () => cabecera.usuario },
            {
              label: 'Total', value: () => {
                const monto = detalles.reduce(
                  (accumlate, item) => accumlate + item.costo * item.cantidad,
                  0,
                );

                return formatCurrency(monto, cabecera.codiso)
              }
            },
          ].map((item, i) => (
            <div key={i} className="grid grid-cols-1 md:grid-cols-4 gap-4 py-3">
              <p>{item.label}</p>
              <p className="md:col-span-3 font-bold">{item.value()}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  renderDetalles() {
    const { loading, cabecera, detalles } = this.state;

    if (loading) return null;

    return (
      <div className="mb-8 bg-white overflow-hidden">
        <h2 className="text-lg font-semibold mb-3">Detalles</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#111727] text-left text-white text-sm">
              <tr>
                <th className="p-4">#</th>
                <th className="p-4">Imagen</th>
                <th className="p-4">Producto</th>
                <th className="p-4">Costo</th>
                <th className="p-4">Categoría</th>
                <th className="p-4 text-right">Impuesto</th>
                <th className="p-4 text-right">Cantidad</th>
                <th className="p-4 text-right">Importe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {
                detalles.map((item, index) => {
                  return (
                    <React.Fragment key={index}>
                      <tr className="hover:bg-gray-50">
                        <td className="p-4">{item.id}</td>
                        <td className="p-4 text-center">
                          <div className="max-w-24 aspect-square relative flex items-center justify-center overflow-hidden border border-gray-200 rounded">
                            <Image
                              default={images.noImage}
                              src={item.imagen}
                              alt={item.producto}
                              overrideClass="max-w-full max-h-full w-auto h-auto object-contain block"
                            />
                          </div>
                        </td>
                        <td className="p-4">
                          <p className="font-mono text-sm text-gray-500">{item.codigo}</p>
                          <p className="text-black uppercase">{item.producto}</p>
                        </td>
                        <td className="p-4 text-left">
                          {formatCurrency(item.costo, cabecera.codiso)} x <small>{item.medida}</small>
                        </td>
                        <td className="p-4">{item.categoria}</td>
                        <td className="p-4 text-right">{item.impuesto}</td>
                        <td className="p-4 text-right">{rounded(item.cantidad)}</td>
                        <td className="p-4 font-medium text-right">
                          {formatCurrency(item.cantidad * item.costo, cabecera.codiso)}
                        </td>
                      </tr>
                    </React.Fragment>
                  );
                })
              }
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  renderTotal() {
    const { loading, cabecera, detalles } = this.state;

    if (loading) return null;

    let subTotal = 0;
    let total = 0;

    for (const item of detalles) {
      const cantidad = item.cantidad;
      const valor = item.costo;
      const impuesto = item.porcentaje;

      const valorActual = cantidad * valor;
      const valorSubNeto = calculateTaxBruto(impuesto, valorActual);
      const valorImpuesto = calculateTax(impuesto, valorSubNeto);
      const valorNeto = valorSubNeto + valorImpuesto;

      subTotal += valorSubNeto;
      total += valorNeto;
    }

    const impuestosGenerado = () => {
      const resultado = detalles.reduce((acc, item) => {
        const total = item.cantidad * item.costo;
        const subTotal = calculateTaxBruto(item.porcentaje, total);
        const impuestoTotal = calculateTax(item.porcentaje, subTotal);

        const existingImpuesto = acc.find(
          (imp) => imp.idImpuesto === item.idImpuesto,
        );

        if (existingImpuesto) {
          existingImpuesto.valor += impuestoTotal;
        } else {
          acc.push({
            idImpuesto: item.idImpuesto,
            nombre: item.impuesto,
            valor: impuestoTotal,
          });
        }

        return acc;
      }, []);

      return resultado.map((impuesto, index) => (
        <tr key={index}>
          <th className="p-2 text-gray-600 text-right">{impuesto.nombre}:</th>
          <td className="p-2 text-gray-900 font-medium text-right">
            {formatCurrency(impuesto.valor, cabecera.codiso)}
          </td>
        </tr>
      ));
    };

    return (
      <div className="mb-8 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-start-9 lg:col-span-4">
          <div className="bg-white overflow-hidden">
            <table className="w-full text-right">
              <tbody>
                <tr>
                  <th className="p-2 text-gray-600 text-right">SUB TOTAL:</th>
                  <td className="p-2 text-gray-900 font-medium text-right">
                    {formatCurrency(subTotal, cabecera.codiso)}
                  </td>
                </tr>
                {impuestosGenerado()}
                <tr>
                  <td colSpan={2} className="py-2">
                    <div className="border-t border-gray-200"></div>
                  </td>
                </tr>
                <tr>
                  <th className="p-2 text-gray-800 font-bold text-right text-lg">TOTAL:</th>
                  <td className="p-2 text-gray-900 font-bold text-right text-lg">
                    {formatCurrency(total, cabecera.codiso)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  render() {
    const { loading, msgLoading, cabecera, isOpenSendWhatsapp } = this.state;

    return (
      <ContainerWrapper>
        <SpinnerView
          loading={loading}
          message={msgLoading}
        />

        <Title
          title="Orden de Compra"
          subTitle="DETALLE"
          handleGoBack={this.goBackView}
        />

        <ModalSendWhatsApp
          isOpen={isOpenSendWhatsapp}
          person={cabecera}
          handleClose={this.handleCloseSendWhatsapp}
          handleProcess={this.handleProcessSendWhatsapp}
          documents={[
            {
              label: "- Seleccionar Formato -",
              value: ""
            },
            {
              label: "Formato A4",
              value: "A4"
            },
            {
              label: "Formato 80mm",
              value: "80mm"
            },
            {
              label: "Formato 58mm",
              value: "58mm"
            },
            {
              label: "Formato Lista",
              value: "list"
            }
          ]}
        />

        {/* Acciones */}
        <div className="mb-6 flex flex-wrap gap-3">
          <button
            className="px-4 py-2 bg-white border border-gray-300 text-sm font-medium rounded-lg text-gray-700 hover:bg-gray-500 flex items-center gap-2"
            onClick={this.handlePrintPdf.bind(this, 'document', "A4")}
          >
            <Printer className="w-4 h-4" /> A4
          </button>

          <button
            className="px-4 py-2 bg-white border border-gray-300 text-sm font-medium rounded-lg text-gray-700 hover:bg-gray-500 flex items-center gap-2"
            onClick={this.handlePrintPdf.bind(this, 'document', '80mm')}
          >
            <Printer className="w-4 h-4" /> 80MM
          </button>

          <button
            className="px-4 py-2 bg-white border border-gray-300 text-sm font-medium rounded-lg text-gray-700 hover:bg-gray-500 flex items-center gap-2"
            onClick={this.handlePrintPdf.bind(this, 'document', '58mm')}
          >
            <Printer className="w-4 h-4" /> 58MM
          </button>

          <button
            className="px-4 py-2 bg-white border border-gray-300 text-sm font-medium rounded-lg text-gray-700 hover:bg-gray-500 flex items-center gap-2"
            onClick={this.handlePrintPdf.bind(this, 'preview', 'A4')}
          >
            <Printer className="w-4 h-4" /> Lista
          </button>

          <button
            className="px-4 py-2 bg-green-600 border border-gray-300 text-sm font-medium rounded-lg text-white hover:bg-green-500 flex items-center gap-2"
            onClick={this.handleOpenSendWhatsapp}
          >
            <i className="fa fa-whatsapp"></i> Whatsapp
          </button>
        </div>

        {/* Cabecera */}
        {this.renderCabecera()}

        {/* Detalles */}
        {this.renderDetalles()}

        {/* Totales */}
        {this.renderTotal()}
      </ContainerWrapper>
    );
  }
}

OrdenCompraDetalle.propTypes = {
  history: PropTypes.shape({
    goBack: PropTypes.func.isRequired,
  }).isRequired,
  location: PropTypes.shape({
    search: PropTypes.string,
  }),
  whatsAppAsync: PropTypes.func,
};


const mapDispatchToProps = {
  whatsAppAsync
};

const mapStateToProps = (state) => {
  return {
    predeterminado: state.predeterminado,
  };
};

const ConnectedOrdenCompraDetalle = connect(
  mapStateToProps,
  mapDispatchToProps,
)(OrdenCompraDetalle);

export default ConnectedOrdenCompraDetalle;

