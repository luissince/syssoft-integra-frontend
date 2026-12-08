import React from 'react';
import {
  calculateTax,
  calculateTaxBruto,
  convertNullText,
  formatDecimal,
  formatNumberWithZeros,
  getRowCellIndex,
  isEmpty,
  keyNumberPhone,
  formatCurrency,
  rounded,
  text,
  millimetersToDots,
} from '../../../../../../helper/utils.helper';
import { connect } from 'react-redux';
import { PosContainerWrapper } from '../../../../../../components/Container';
import {
  getPreferidoPersona,
  comboComprobante,
  comboMoneda,
  filtrarPersona,
  comboTipoDocumento,
  comboAlmacen,
  forSaleCotizacion,
  forSaleVenta,
  comboImpuesto,
  filtrarProductoVenta,
  createVenta,
  forSalePedido,
} from '../../../../../../network/rest/principal.network';
import SuccessReponse from '../../../../../../model/class/response';
import ErrorResponse from '../../../../../../model/class/error-response';
import { CANCELED } from '../../../../../../model/types/types';
import CustomComponent from '@/components/CustomComponent';
import { VENTA } from '../../../../../../model/types/tipo-comprobante';
import PropTypes from 'prop-types';
import {
  TIPO_TRATAMIENTO_PRODUCTO_UNIDADES,
  TIPO_TRATAMIENTO_PRODUCTO_VALOR_MONETARIO,
  TIPO_TRATAMIENTO_PRODUCTO_A_GRANEL,
  TIPO_TRATAMIENTO_PRODUCTO_NINGUNO,
} from '../../../../../../model/types/tipo-tratamiento-producto';
import { FORMA_PAGO_CONTADO } from '../../../../../../model/types/forma-pago';
import ModalProdcutos from '../common/ModalProductos';
import { documentsPdfVentaBlob, documentsPdfVentaUrl, getDni, getRuc } from '@/network/rest/api-client';

import { images } from '../../../../../../helper';
import Input from '../../../../../../components/Input';
import Select from '../../../../../../components/Select';
import Button from '../../../../../../components/Button';
import SearchInput from '../../../../../../components/SearchInput';
import ModalVenta from '../common/ModalVenta';
import ModalCotizacion from '../common/ModalCotizacion';
import { SpinnerView } from '../../../../../../components/Spinner';
import SidebarConfiguration from '../../../../../../components/SidebarConfiguration';
import ModalAgregar from '../common/ModalAgregar';
import ButtonsOpciones from './component/ButtonsOpciones';
import ModalPrecios from './component/ModalPrecios';
import ModalCantidad from './component/ModalCantidad';
import ModalDatos from './component/ModalDatos';
import ModalTransaccion from '../../../../../../components/ModalTransaccion';
import {
  ModalImpresion
} from '../../../../../../components/MultiModal';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../../../../components/Table';
import Image from '../../../../../../components/Image';
import ModalPedido from '../common/ModalPedido';
import { JURIDICA } from '@/model/types/tipo-entidad';
import pdfVisualizer from 'pdf-visualizer';
import { alertKit } from 'alert-kit';
import ModalPresentacion from './component/ModalPresentacion';
import { cn } from '@/lib/utils';
import { setVentaCrearClasico } from '@/redux/ventasSlice';
import { productoPreferidoAsync, setProductosPreferidos } from '@/redux/productosSlice';
import { printAsync } from '@/redux/printer.slice';
import { PrinterCommands } from '@/model/class/plugin-printer-escpos';

/**
 * Componente que representa una funcionalidad específica.
 * @extends CustomComponent
 */
class VentaCrearEscritorio extends CustomComponent {
  constructor(props) {
    super(props);

    this.state = {
      // Atributos de carga
      loading: true,
      msgLoading: 'Cargando datos...',

      // Atributos principales
      idVenta: '',
      idComprobante: '',
      codigoBarras: '',
      detalleVenta: [],

      // Lista de datos
      comprobantes: [],
      impuestos: [],
      monedas: [],
      almacenes: [],
      tiposDocumentos: [],

      // Atributos libres
      nombreComporbante: '',
      codiso: '',
      importeTotal: 0,

      // Atributos del modal impresión
      isOpenImpresion: false,

      // Atributos del modal agregar
      isOpenAgregar: false,

      // Atributos del modal productos
      isOpenProductos: false,

      // Atributos del modal cotización
      isOpenCotizacion: false,
      cotizacion: null,

      // Atributos del modal pedido
      isOpenPedido: false,
      pedido: null,

      // Atributos del modal venta
      isOpenVenta: false,

      // Atributos del modal cobrar
      isOpenTerminal: false,

      // Atributos del modal precios
      isOpenPrecios: false,

      // Atributos del modal cantidad
      isOpenCantidad: false,

      // Atributos del modal datos
      isOpenDatos: false,

      // Atributos del modal presentación
      isOpenPresentacion: false,

      // Atributos del modal configuración
      idImpuesto: '',
      idMoneda: '',
      idAlmacen: '',
      observacion: '',
      nota: '',
      cacheConfiguracion: null,

      // Atributos del modal cobro
      loadingModal: false,
      formaPago: FORMA_PAGO_CONTADO,

      // Filtrar cliente
      nuevoCliente: null,
      cliente: null,
      clientes: [],

      // Atributos del cliente formulario
      loadingCliente: false,
      msgLoadingCliente: 'Consultado datos...',
      idTipoDocumento: '',
      numeroDocumento: '',
      informacion: '',
      numeroCelular: '',
      email: '',
      direccion: '',

      // Id principales
      idSucursal: this.props.token.project.idSucursal,
      idUsuario: this.props.token.userToken.idUsuario,
    };

    this.initial = { ...this.state };

    // Atributos generales
    this.redCodigoBarras = React.createRef();

    // Referencia al modal de productos
    this.refModalProductos = React.createRef();

    // Referencia al modal de cotizaciones
    this.refModalCotizacion = React.createRef();

    // Referencia al modal de cotización
    this.refModalPedido = React.createRef();

    // Referencia al modal de ventas
    this.refModalVenta = React.createRef();

    // Referencia al tipo de comprobante
    this.refComprobante = React.createRef();

    // Referencia al modal agregar
    this.refModalAgregar = React.createRef();

    // Referencia al modal agregar
    this.refModalPrecios = React.createRef();

    // Referencia al modal agregar
    this.refModalCantidad = React.createRef();

    // Referencia al modal agregar
    this.refModalDatos = React.createRef();

    // Referencia al modal presentación
    this.refModalPresentacion = React.createRef();

    // Atributos para el modal configuración
    this.idSidebarConfiguration = 'idSidebarConfiguration';
    this.refImpuesto = React.createRef();
    this.refMoneda = React.createRef();
    this.refAlmacen = React.createRef();
    this.refObservacion = React.createRef();
    this.refNota = React.createRef();

    // Atributos para el modal cliente
    this.refIdTipoDocumento = React.createRef();
    this.refPersona = React.createRef();
    this.refNumeroDocumento = React.createRef();
    this.refInformacion = React.createRef();
    this.refNumeroCelular = React.createRef();
    this.refEmail = React.createRef();
    this.refDireccion = React.createRef();

    this.refTable = React.createRef();
    this.index = -1;

    this.abortControllerView = new AbortController();
    this.abortControllerCotizacion = new AbortController();
    this.abortControllerPedido = new AbortController();
    this.abortControllerVenta = new AbortController();
    this.abortControllerCliente = null;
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

  /**
   * @description Método que se ejecuta después de que el componente se haya montado en el DOM.
   */
  async componentDidMount() {
    document.addEventListener('keydown', this.handleDocumentKeyDown);
    await this.loadingData();
  }

  /**
   * @description Método que se ejecuta antes de que el componente se desmonte del DOM.
   */
  componentWillUnmount() {
    document.removeEventListener('keydown', this.handleDocumentKeyDown);

    this.abortControllerView.abort();
    this.abortControllerCotizacion.abort();
    this.abortControllerVenta.abort();

    if (this.abortControllerCliente) {
      this.abortControllerCliente.abort();
    }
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

  loadingData = async () => {
    const ventaCrearClasico = this.props.ventaCrearClasico;
    if (
      ventaCrearClasico &&
      ventaCrearClasico.state &&
      ventaCrearClasico.local
    ) {
      this.setState(ventaCrearClasico.state, () => {
        this.index = ventaCrearClasico.local.index;

        const cliente = {
          idTipoDocumento: ventaCrearClasico.state.idTipoDocumento,
          documento: ventaCrearClasico.state.numeroDocumento,
          informacion: ventaCrearClasico.state.informacion,
          celular: ventaCrearClasico.state.numeroCelular,
          email: ventaCrearClasico.state.email,
          direccion: ventaCrearClasico.state.direccion,
        };

        this.handleSelectItemCliente(cliente);
      });
    } else {
      const [
        venta,
        monedas,
        impuestos,
        predeterminado,
        tiposDocumentos,
        almacenes,
      ] = await Promise.all([
        this.fetchComprobante(VENTA),
        this.fetchMoneda(),
        this.fetchImpuesto(),
        this.fetchPersonaPredeterminado({ cliente: '1' }),
        this.fetchTipoDocumento(),
        this.fetchAlmacen({ idSucursal: this.state.idSucursal }),
      ]);

      const comprobantes = [...venta];
      const monedaFilter = monedas.find((item) => item.nacional === 1);
      const impuestoFilter = impuestos.find((item) => item.preferido === 1);
      const comprobanteFilter = comprobantes.find(
        (item) => item.preferida === 1,
      );
      const almacenFilter = almacenes.find((item) => item.predefinido === 1);

      if (typeof predeterminado === 'object') {
        this.handleSelectItemCliente(predeterminado);
      }

      await this.setStateAsync({
        comprobantes,
        monedas,
        impuestos,
        almacenes,

        idComprobante: comprobanteFilter ? comprobanteFilter.idComprobante : '',
        nombreComporbante: !comprobanteFilter
          ? 'Ninguno'
          : comprobanteFilter.nombre,

        idTipoDocumento:
          typeof predeterminado === 'object'
            ? predeterminado.idTipoDocumento
            : '',

        idMoneda: monedaFilter ? monedaFilter.idMoneda : '',
        codiso: monedaFilter ? monedaFilter.codiso : 'PEN',

        idImpuesto: impuestoFilter ? impuestoFilter.idImpuesto : '',

        idAlmacen: almacenFilter ? almacenFilter.idAlmacen : '',

        tiposDocumentos,

        loading: false,
      });

      const productos = await this.fetchProductoPreferidos({
        tipo: 2,
        filtrar: "",
        idAlmacen: almacenFilter ? almacenFilter.idAlmacen : "",
        posicionPagina: 0,
        filasPorPagina: 100,
      });
      this.props.setProductosPreferidos(productos);
      this.redCodigoBarras.current.focus();
      this.updateReduxState();
    }
  };

  updateReduxState() {
    this.props.setVentaCrearClasico({
      state: this.state,
      local: {
        index: this.index,
      }
    })
  }

  clearView = () => {
    this.setState(this.initial, async () => {
      await this.refPersona.current.restart();
      await this.props.setVentaCrearClasico({
        state: null,
        local: null,
      });
      await this.loadingData();
      this.index = -1;

      this.updateReduxState();
    });
  };

  async fetchComprobante(tipo) {
    const params = {
      tipo: tipo,
      idSucursal: this.state.idSucursal,
    };

    const response = await comboComprobante(
      params,
      this.abortControllerView.signal,
    );

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async fetchMoneda() {
    const response = await comboMoneda();

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async fetchImpuesto() {
    const response = await comboImpuesto();

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async fetchPersonaPredeterminado(params) {
    const response = await getPreferidoPersona(params);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async fetchProductoPreferidos(params) {
    const response = await filtrarProductoVenta(
      params,
      this.abortControllerView.signal,
    );

    if (response instanceof SuccessReponse) {
      return response.data.result;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async fetchTipoDocumento() {
    const response = await comboTipoDocumento(this.abortControllerView.signal);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async fetchFiltrarPersona(params) {
    const response = await filtrarPersona(params);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async fetchAlmacen(params) {
    const response = await comboAlmacen(
      params,
      this.abortControllerView.signal,
    );

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async reloadProductoPreferidos(callback = function () { }) {
    const productos = await this.fetchProductoPreferidos({
      tipo: 2,
      filtrar: "",
      idAlmacen: this.state.idAlmacen,
      posicionPagina: 0,
      filasPorPagina: 100,
    });
    this.props.setProductosPreferidos(productos);
    await this.setStateAsync({ productos: productos });
    callback();
  }

  calculateTotal = () => {
    this.setState((prevState) => ({
      importeTotal: prevState.detalleVenta.reduce((accumulator, item) => {
        const cantidad =
          item.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_NINGUNO
            ? item.cantidad
            : item.inventarios.reduce(
              (acc, current) => acc + current.cantidad,
              0,
            );

        const totalProductPrice = item.precio * cantidad;
        return accumulator + totalProductPrice;
      }, 0),
    }));
  };

  addItemDetalle = (producto, precio, cantidad, index = -1) => {
    const { almacenes, idAlmacen, idImpuesto, detalleVenta } = this.state;

    // Clonar el estado actual de detalleVenta para evitar mutaciones directas
    const detalles = structuredClone(detalleVenta);

    // Encontrar el almacén actual
    const almacen = almacenes.find((item) => item.idAlmacen == idAlmacen);

    // Buscar si el producto ya existe en los detalles
    const existingItem = detalles.find(
      (item) => item.idProducto === producto.idProducto,
    );

    // Función auxiliar para crear un nuevo inventario
    const createInventory = (can) => ({
      idAlmacen: almacen.idAlmacen,
      almacen: almacen.nombre,
      idInventario: producto.idInventario,
      cantidad: can
    });

    // Función auxiliar para crear un nuevo item de detalle
    const createNewItem = (pre) => ({
      id: index === -1 ? detalleVenta.length + 1 : index,
      idProducto: producto.idProducto,
      codigo: producto.codigo,
      nombreProducto: producto.nombreProducto,
      imagen: producto.imagen,
      idImpuesto: idImpuesto,
      precio: pre,
      medida: producto.medida,
      idTipoTratamientoProducto: producto.idTipoTratamientoProducto,
      idTipoProducto: producto.idTipoProducto,
    });

    // Lógica principal basada en el tipo de tratamiento del producto
    if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_UNIDADES) {
      if (!existingItem) {
        const newAmount = cantidad
          ? Number(producto.cantidad)
          : 1;

        const newItem = createNewItem(Number(producto.precio));
        newItem.inventarios = [createInventory(newAmount)];

        return [...detalles, newItem];
      } else {
        for (const inventario of existingItem.inventarios) {
          if (inventario.idInventario === producto.idInventario) {
            inventario.cantidad += 1;
          }
        }
      }
    }

    if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_VALOR_MONETARIO) {
      if (!existingItem) {
        const newItem = createNewItem(Number(precio));
        newItem.inventarios = [createInventory(1)];

        return [...detalles, newItem];
      } else {
        existingItem.precio = Number(precio);
      }
    }

    if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_A_GRANEL) {
      if (!existingItem) {
        const newItem = createNewItem(Number(producto.precio));
        newItem.inventarios = [createInventory(Number(cantidad))];

        return [...detalles, newItem];
      } else {
        for (const inventario of existingItem.inventarios) {
          if (inventario.idInventario === producto.idInventario) {
            inventario.cantidad = Number(cantidad);
          }
        }
      }
    }

    if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_NINGUNO) {
      if (!existingItem) {
        const newItem = createNewItem(
          precio ? Number(precio) : Number(producto.precio),
        );
        newItem.cantidad = 1;

        return [...detalles, newItem];
      }
    }

    return detalles;
  };

  generateTotals = () => {
    const { codiso, detalleVenta, impuestos } = this.state;

    const subTotal = detalleVenta.reduce((accumulator, item) => {
      const cantidad =
        item.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_NINGUNO
          ? item.cantidad
          : item.inventarios.reduce(
            (acc, current) => acc + current.cantidad,
            0,
          );

      const precio = item.precio;
      const filter = impuestos.filter(
        (imp) => imp.idImpuesto === item.idImpuesto,
      );
      const impuesto = filter.length > 0 ? filter[0].porcentaje : 0;

      const total = cantidad * precio;
      return accumulator + calculateTaxBruto(impuesto, total);
    }, 0);

    const impuestosTotal = () => {
      const resultado = detalleVenta.reduce((acc, item) => {
        const impuesto = impuestos.find(
          (imp) => imp.idImpuesto === item.idImpuesto,
        );

        if (impuesto) {
          const cantidad =
            item.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_NINGUNO
              ? item.cantidad
              : item.inventarios.reduce(
                (acc, current) => acc + current.cantidad,
                0,
              );

          const total = cantidad * item.precio;
          const subTotal = calculateTaxBruto(impuesto.porcentaje, total);
          const impuestoTotal = calculateTax(impuesto.porcentaje, subTotal);

          const existingImpuesto = acc.find(
            (imp) => imp.idImpuesto === impuesto.idImpuesto,
          );

          if (existingImpuesto) {
            existingImpuesto.valor += impuestoTotal;
          } else {
            acc.push({
              idImpuesto: impuesto.idImpuesto,
              nombre: impuesto.nombre,
              valor: impuestoTotal,
            });
          }
        }

        return acc;
      }, []);

      return resultado.map((impuesto, index) => {
        return (
          <div
            key={index}
            className="d-flex justify-content-between justify-content-between"
          >
            <span className="text-sm">{impuesto.nombre}:</span>
            <span className="text-sm text-right">
              {formatCurrency(impuesto.valor, codiso)}
            </span>
          </div>
        );
      });
    };

    const total = detalleVenta.reduce((accumulator, item) => {
      const cantidad =
        item.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_NINGUNO
          ? item.cantidad
          : item.inventarios.reduce(
            (acc, current) => acc + current.cantidad,
            0,
          );

      const totalProductPrice = item.precio * cantidad;
      return accumulator + totalProductPrice;
    }, 0);

    return (
      <div className="p-2" style={{ borderTop: '1px solid #cbd5e1' }}>
        <div
          className="w-100"
          style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px' }}
        >
          <div className="d-flex justify-content-between">
            <span className="text-sm">Sub Total:</span>
            <span className="text-sm text-right">
              {formatCurrency(subTotal, codiso)}
            </span>
          </div>

          {impuestosTotal()}

          <div className="d-flex justify-content-between">
            <span className="text-base">Total:</span>
            <span className="text-base text-right">
              {formatCurrency(total, codiso)}
            </span>
          </div>
        </div>
      </div>
    );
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

  handleDocumentKeyDown = (event) => {
    if (
      event.key === 'F1' &&
      !this.state.isOpenProductos &&
      !this.state.isOpenImpresion &&
      !this.state.isOpenTerminal &&
      !this.state.isOpenAgregar &&
      !this.state.isOpenCotizacion &&
      !this.state.isOpenCotizacion &&
      !this.state.isOpenVenta
    ) {
      this.handleOpenSale();
    }

    if (
      event.key === 'F2' &&
      !this.state.isOpenProductos &&
      !this.state.isOpenImpresion &&
      !this.state.isOpenTerminal &&
      !this.state.isOpenAgregar &&
      !this.state.isOpenCotizacion &&
      !this.state.isOpenCotizacion &&
      !this.state.isOpenVenta
    ) {
      this.handleOpenProductos();
    }

    if (
      (event.ctrlKey || event.metaKey) &&
      (event.key === 'd' || event.key === 'D')
    ) {
      this.redCodigoBarras.current.focus();
    }
  };

  handleAddItem = async (producto) => {
    if (producto.precio <= 0) {
      alertKit.warning({
        title: 'Venta',
        message: '¡El precio no puede tener un valor de 0!',
      });
      return;
    }

    if (
      producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_UNIDADES ||
      producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_NINGUNO
    ) {
      const detalles = this.addItemDetalle(producto, null, null);

      this.setState({ detalleVenta: detalles }, () => {
        this.updateReduxState();
        this.calculateTotal();
      });
    }

    if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_VALOR_MONETARIO) {
      this.handleOpenAgregar(
        'Ingrese el valor monetario (S/, $ u otro) del producto o el total.',
        'Monto:',
        producto,
      );
    }

    if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_A_GRANEL) {
      this.handleOpenAgregar(
        'Ingrese el peso del producto (KM, GM u otro).',
        'Peso:',
        producto,
      );
    }
  };

  handleRemoveItem = (producto) => {
    this.setState(
      (prevState) => ({
        detalleVenta: prevState.detalleVenta
          .filter((item) => item.idProducto !== producto.idProducto)
          .map((item, index) => ({
            ...item,
            id: ++index,
          })),
      }),
      () => {
        if (isEmpty(this.state.detalleVenta)) {
          this.index = -1;
        }
      },
    );

    this.calculateTotal();
  };

  handleInputCodigoBarras = (event) => {
    this.setState({ codigoBarras: event.target.value });
  };

  handleOnKeyDownCodigoBarras = async (event) => {
    if (event.key === 'Enter') {
      this.setState({
        loading: true,
        msgLoading: 'Buscando producto...',
      });

      const params = {
        tipo: 1,
        filtrar: this.state.codigoBarras,
        idAlmacen: this.state.idAlmacen,
        posicionPagina: 0,
        filasPorPagina: 1,
      };

      const response = await filtrarProductoVenta(params);
      if (response instanceof SuccessReponse) {
        if (!isEmpty(response.data.lists)) {
          this.handleAddItem(response.data.result[0]);
        }

        this.setState({
          loading: false,
          codigoBarras: '',
        });
        this.redCodigoBarras.current.focus();
      }

      if (response instanceof ErrorResponse) {
        if (response.getType() === CANCELED) return;

        this.setState({
          loading: false,
          codigoBarras: '',
        });
        this.redCodigoBarras.current.focus();
      }
    }
  };

  handleOpenSale = async () => {
    const tipoDocumento = this.state.tiposDocumentos.find(
      (item) => item.idTipoDocumento === this.state.idTipoDocumento,
    );

    if (isEmpty(this.state.detalleVenta)) {
      alertKit.warning({
        title: 'Venta',
        message: 'La lista de productos esta vacía.',
      }, () => {
        this.redCodigoBarras.current.focus();
      });
      return;
    }

    if (isEmpty(this.state.idComprobante)) {
      alertKit.warning({
        title: 'Venta',
        message: 'Seleccione un comprobante.',
      }, () => {
        this.refComprobante.current.focus();
      });
      return;
    }

    if (isEmpty(this.state.idTipoDocumento)) {
      alertKit.warning({
        title: 'Venta',
        message: 'Seleccione el tipo de documento.',
      }, () => {
        this.refIdTipoDocumento.current.focus();
      });
      return;
    }

    if (isEmpty(this.state.numeroDocumento)) {
      alertKit.warning({
        title: 'Venta',
        message: 'Ingrese el número de documento.',
      }, () => {
        this.refNumeroDocumento.current.focus();
      });
      return;
    }

    if (
      tipoDocumento &&
      tipoDocumento.obligado === 1 &&
      tipoDocumento.longitud !== this.state.numeroDocumento.length
    ) {
      alertKit.warning({
        title: 'Venta',
        message: `El número de documento por ser ${tipoDocumento.nombre} tiene que tener una longitud de ${tipoDocumento.longitud} carácteres.`,
      }, () => {
        this.refNumeroDocumento.current.focus();
      });
      return;
    }

    if (isEmpty(this.state.informacion)) {
      alertKit.warning({
        title: 'Venta',
        message: 'Ingrese los datos del cliente.',
      }, () => {
        this.refInformacion.current.focus();
      });
      return;
    }

    await this.setStateAsync({
      nuevoCliente: {
        idTipoDocumento: this.state.idTipoDocumento,
        numeroDocumento: text(this.state.numeroDocumento),
        informacion: text(this.state.informacion),
        numeroCelular: text(this.state.numeroCelular),
        email: text(this.state.email),
        direccion: text(this.state.direccion),
      },
    });

    this.handleOpenModalTerminal();
  };

  handleClearSale = async () => {
    const accept = await alertKit.question({
      title: 'Venta',
      message: 'Los productos serán eliminados de la venta actual ¿Desea continuar?',
      acceptButton: { html: "<i class='fa fa-check'></i> Aceptar" },
      cancelButton: { html: "<i class='fa fa-close'></i> Cancelar" },
    });;

    if (accept) {
      this.clearView();
    }
  };

  handleSelectComprobante = (event) => {
    const comprobante = this.state.comprobantes.find(
      (item) => item.idComprobante == event.target.value,
    );

    this.setState({
      idComprobante: event.target.value,
      nombreComporbante: !comprobante ? 'Ninguno' : comprobante.nombre,
    }, () => {
      this.updateReduxState();
    });
  };

  //------------------------------------------------------------------------------------------
  // Acciones del modal terminal
  //------------------------------------------------------------------------------------------
  handleOpenModalTerminal = () => {
    this.setState({ isOpenTerminal: true });
  };

  handleProcessContado = async (
    idFormaPago,
    metodoPagosLista,
    notaTransacion,
    callback = async function () { },
  ) => {
    const {
      nuevoCliente,
      idUsuario,
      idSucursal,
      cliente,
      idImpuesto,
      idMoneda,
      idComprobante,
      cotizacion,
      observacion,
      nota,
      detalleVenta,
    } = this.state;

    const accept = await alertKit.question({
      title: 'Venta',
      message: '¿Estás seguro de continuar?',
      acceptButton: {
        html: "<i class='fa fa-check'></i> Aceptar",
      },
      cancelButton: {
        html: "<i class='fa fa-close'></i> Cancelar",
      },
    });

    if (accept) {
      const data = {
        idFormaPago: idFormaPago,
        idComprobante: idComprobante,
        idMoneda: idMoneda,
        idImpuesto: idImpuesto,
        idCliente: cliente.idPersona,
        idSucursal: idSucursal,
        observacion: observacion,
        nota: nota,
        idUsuario: idUsuario,
        estado: 1,
        nuevoCliente: nuevoCliente,
        idCotizacion: (cotizacion && cotizacion.idCotizacion) || null,
        detalleVenta: detalleVenta,
        idPlazo: null,
        notaTransacion,
        bancosAgregados: metodoPagosLista,
      };

      await callback();
      alertKit.loading({
        message: 'Procesando venta...',
      });

      const response = await createVenta(data);

      if (response instanceof SuccessReponse) {
        alertKit.close();
        this.handleOpenImpresion(response.data.idVenta);
      }

      if (response instanceof ErrorResponse) {
        const data = response.getBody();

        if (typeof data === "string") {
          alertKit.warning({
            title: "Venta",
            message: response.getMessage(),
          });
        }

        if (data instanceof Array) {
          const body = response.getBody().map(
            (item) =>
              `<tr>
                    <td>
                      ${item.codigo}
                      <br />
                      ${item.nombre}
                    </td>
                    <td>${formatDecimal(item.cantidadActual)}</td>
                    <td>${formatDecimal(item.cantidadReal)}</td>
                    <td>${formatDecimal(
                item.cantidadActual - item.cantidadReal,
              )}</td>
                </tr>`,
          );

          const html = `
            <div class="d-flex flex-column align-items-center">
              <h5>Productos con cantidades faltantes</h5>
              <table class="table">
                  <thead>
                      <tr>
                          <th>Producto</th>
                          <th>Cantidad a Vender</th>
                          <th>Cantidad de Inventario</th>
                          <th>Cantidad Faltante</th>
                      </tr>
                  </thead>
                  <tbody>
                  ${body}
                  </tbody>
              </table>            
            </div>`;

          alertKit.html({
            title: 'Venta',
            bodyInnerHTML: html,
          });
        }
      }
    }
  };

  handleProcessCredito = async (
    idFormaPago,
    idPlazo,
    notaTransacion,
    callback = async function () { },
  ) => {
    const {
      nuevoCliente,
      idUsuario,
      idSucursal,
      cliente,
      idImpuesto,
      idMoneda,
      idComprobante,
      cotizacion,
      observacion,
      nota,
      detalleVenta,
    } = this.state;


    const accept = await alertKit.question({
      title: 'Venta',
      message: '¿Estás seguro de continuar?',
      acceptButton: {
        html: "<i class='fa fa-check'></i> Aceptar",
      },
      cancelButton: {
        html: "<i class='fa fa-close'></i> Cancelar",
      },
    });

    if (accept) {
      const data = {
        idFormaPago: idFormaPago,
        idComprobante: idComprobante,
        idMoneda: idMoneda,
        idImpuesto: idImpuesto,
        idCliente: cliente.idPersona,
        idSucursal: idSucursal,
        observacion: observacion,
        nota: nota,
        idUsuario: idUsuario,
        estado: 2,
        nuevoCliente: nuevoCliente,
        idCotizacion: (cotizacion && cotizacion.idCotizacion) || null,
        detalleVenta: detalleVenta,
        idPlazo: idPlazo,
        notaTransacion,
      };

      await callback();
      alertKit.loading({
        message: 'Procesando venta...',
      });

      const response = await createVenta(data);

      if (response instanceof SuccessReponse) {
        alertKit.close();
        this.handleOpenImpresion(response.data.idVenta);
      }

      if (response instanceof ErrorResponse) {
        const data = response.getBody();

        if (typeof data === "string") {
          alertKit.warning({
            title: "Venta",
            message: response.getMessage(),
          });
        }

        if (data instanceof Array) {
          const body = response.getBody().map(
            (item) =>
              `<tr>
                    <td>
                      ${item.codigo}
                      <br />
                      ${item.nombre}
                    </td>
                    <td>${formatDecimal(item.cantidadActual)}</td>
                    <td>${formatDecimal(item.cantidadReal)}</td>
                    <td>${formatDecimal(
                item.cantidadActual - item.cantidadReal,
              )}</td>
                </tr>`,
          );

          const html = `
            <div class="d-flex flex-column align-items-center">
              <h5>Productos con cantidades faltantes</h5>
              <table class="table">
                  <thead>
                      <tr>
                          <th>Producto</th>
                          <th>Cantidad a Vender</th>
                          <th>Cantidad de Inventario</th>
                          <th>Cantidad Faltante</th>
                      </tr>
                  </thead>
                  <tbody>
                  ${body}
                  </tbody>
              </table>            
            </div>`;

          alertKit.html({
            title: 'Venta',
            bodyInnerHTML: html,
          });
        }
      }
    }
  };

  handleCloseModalTerminal = async () => {
    this.setState({ isOpenTerminal: false });
  };

  //------------------------------------------------------------------------------------------
  // Modal de productos
  //------------------------------------------------------------------------------------------
  handleOpenProductos = () => {
    if (isEmpty(this.state.idImpuesto)) {
      alertKit.warning({
        title: 'Venta',
        message: 'Seleccione un impuesto.',
      }, () => {
        this.handleOpenOptions();
        this.refImpuesto.current.focus();
      });
      return;
    }

    if (isEmpty(this.state.idAlmacen)) {
      alertKit.warning({
        title: 'Venta',
        message: 'Seleccione el almacen.',
      }, () => {
        this.handleOpenOptions();
        this.refAlmacen.current.focus();
      });
      return;
    }
    this.setState({ isOpenProductos: true });
  };

  handleCloseProductos = () => {
    this.setState({ isOpenProductos: false }, () => {
      this.updateReduxState();
    });
  };

  //------------------------------------------------------------------------------------------
  // Acciones del modal agregar
  //------------------------------------------------------------------------------------------
  handleOpenAgregar = (titulo, subTitulo, producto) => {
    this.setState({ isOpenAgregar: true });
    this.refModalAgregar.current.loadDatos(titulo, subTitulo, producto);
  };

  handleCloseAgregar = () => {
    this.setState({ isOpenAgregar: false }, () => {
      this.updateReduxState();
    });
  };

  handleSaveAgregar = async (producto, cantidad) => {
    let detalles = structuredClone(this.state.detalleVenta);

    if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_VALOR_MONETARIO) {
      detalles = this.addItemDetalle(producto, parseFloat(cantidad), null);
    }

    if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_A_GRANEL) {
      detalles = this.addItemDetalle(producto, null, parseFloat(cantidad));
    }

    this.setState({ detalleVenta: detalles }, () => {
      this.updateReduxState();
      this.calculateTotal();
    });
  };

  //------------------------------------------------------------------------------------------
  // Acciones del modal precios
  //------------------------------------------------------------------------------------------
  handleOpenPrecios = () => {
    const item = this.state.detalleVenta[this.index];
    if (item) {
      this.setState({ isOpenPrecios: true });
      this.refModalPrecios.current.loadDatos(item);
    }
  };

  handleClosePrecios = () => {
    this.setState({ isOpenPrecios: false }, () => {
      this.updateReduxState();
    });
  };

  handleSavePrecios = (producto, precio) => {
    if (
      producto.precio !== precio &&
      producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_VALOR_MONETARIO
    ) {
      alertKit.warning({
        title: 'Venta',
        message: 'Los productos a granel no se puede cambia el precio.',
      });
      return;
    }

    this.setState((prevState) => ({
      detalleVenta: prevState.detalleVenta.map((item) => {
        if (item.idProducto === producto.idProducto) {
          return {
            ...item,
            precio,
          };
        }
        return item;
      }),
    }));

    this.calculateTotal();
  };

  //------------------------------------------------------------------------------------------
  // Acciones del modal cantidad
  //------------------------------------------------------------------------------------------
  handleOpenCantidad = () => {
    const item = this.state.detalleVenta[this.index];
    if (item) {
      this.setState({ isOpenCantidad: true });
      this.refModalCantidad.current.loadDatos(item);
    }
  };

  handleCloseCantidad = () => {
    this.setState({ isOpenCantidad: false }, () => {
      this.updateReduxState();
    });
  };

  handleSaveCantidad = async (idProducto, inventarios) => {
    this.setState((prevState) => ({
      detalleVenta: prevState.detalleVenta.map((item) => {
        if (item.idProducto === idProducto) {
          return {
            ...item,
            inventarios: inventarios,
          };
        } else {
          return {
            ...item,
          };
        }
      }),
    }));

    this.calculateTotal();
  };

  //------------------------------------------------------------------------------------------
  // Acciones del modal datos
  //------------------------------------------------------------------------------------------
  handleOpenDatos = () => {
    const item = this.state.detalleVenta[this.index];
    if (item) {
      this.setState({ isOpenDatos: true });
      this.refModalDatos.current.loadDatos(item);
    }

    // this.refModalAgregar.current.loadDatos(titulo, subTitulo, producto);
  };

  handleCloseDatos = () => {
    this.setState({ isOpenDatos: false }, () => {
      this.updateReduxState();
    });
  };

  handleSaveDatos = async (producto, descripcion) => {
    this.setState((prevState) => ({
      detalleVenta: prevState.detalleVenta.map((item) => {
        if (item.idProducto === producto.idProducto) {
          return {
            ...item,
            nombreProducto: descripcion,
          };
        }
        return item;
      }),
    }));

    this.calculateTotal();
  };

  //------------------------------------------------------------------------------------------
  // Acciones del modal presentación
  //------------------------------------------------------------------------------------------
  handleOpenPresentacion = () => {
    const item = this.state.detalleVenta[this.index];
    if (item) {
      this.setState({ isOpenPresentacion: true });
      this.refModalPresentacion.current.loadDatos(item);
    }
  }

  handleClosePresentacion = () => {
    this.setState({ isOpenPresentacion: false }, () => {
      this.updateReduxState();
    });
  }

  handleSavePresentacion = (producto, presentacion) => {
    const detalles = structuredClone(this.state.detalleVenta);

    for (const item of detalles) {
      if (item.idProducto === producto.idProducto) {
        for (const inventario of item.inventarios) {
          const inventarioProducto = producto.inventarios.find(
            (inv) => inv.idInventario === inventario.idInventario
          );
          if (inventarioProducto) {
            inventario.cantidad = presentacion.cantidad * presentacion.factor;
          }
        }
      }
    }

    this.setState({ detalleVenta: detalles }, () => this.calculateTotal());
  };

  //------------------------------------------------------------------------------------------
  // Modal de cotización
  //------------------------------------------------------------------------------------------

  handleOpenCotizacion = () => {
    this.setState({ isOpenCotizacion: true });
  };

  handleCloseCotizacion = () => {
    this.setState({ isOpenCotizacion: false }, () => {
      this.updateReduxState();
    });
  };

  handleSeleccionarCotizacion = async (cotizacion) => {
    this.handleCloseCotizacion();

    this.setState({
      loading: true,
      msgLoading: 'Obteniendos datos de la cotización.',
      detalleVenta: [],
      cotizacion: null,
    });

    const params = {
      idCotizacion: cotizacion.idCotizacion,
      idAlmacen: this.state.idAlmacen,
    };

    const response = await forSaleCotizacion(
      params,
      this.abortControllerCotizacion.signal,
    );

    if (response instanceof SuccessReponse) {
      if (isEmpty(response.data.productos)) {
        alertKit.warning({
          title: 'Venta',
          message: 'La cotización no tiene productos, ya que fue utilizado para la venta.',
        }, () => {
          this.clearView();
        });
        return;
      }

      this.handleSelectItemCliente(response.data.cliente);

      const detalles = response.data.productos.flatMap((producto, index) => {
        if ([TIPO_TRATAMIENTO_PRODUCTO_UNIDADES, TIPO_TRATAMIENTO_PRODUCTO_NINGUNO].includes(producto.idTipoTratamientoProducto)) {
          return this.addItemDetalle(
            producto,
            null,
            producto.cantidad,
            index + 1,
          );
        }

        if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_VALOR_MONETARIO) {
          return this.addItemDetalle(
            producto,
            producto.cantidad * producto.precio,
            null,
            index + 1,
          );
        }

        if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_A_GRANEL) {
          return this.addItemDetalle(
            producto,
            null,
            producto.cantidad,
            index + 1,
          );
        }

        return [];
      });

      this.setState(
        { cotizacion, detalleVenta: detalles, loading: false },
        () => {
          this.updateReduxState();
          this.calculateTotal();
        },
      );
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      this.setState({ loading: false }, () => {
        this.updateReduxState();
      });
      alertKit.warning({
        title: 'Venta',
        message: response.getMessage(),
      });
    }
  };

  //------------------------------------------------------------------------------------------
  // Opciones de pedido
  //------------------------------------------------------------------------------------------

  handleOpenPedido = () => {
    this.setState({ isOpenPedido: true });
  };

  handleClosePedido = () => {
    this.setState({ isOpenPedido: false }, () => {
      this.updateReduxState();
    });
  };

  handleSeleccionarPedido = async (pedido) => {
    this.handleCloseCotizacion();
    this.setState({
      loading: true,
      msgLoading: 'Obteniendos datos del pedido.',
      detalleVenta: [],
      cotizacion: null,
      pedido: null,
    });

    const params = {
      idPedido: pedido.idPedido,
      idAlmacen: this.state.idAlmacen,
    };

    const response = await forSalePedido(
      pedido.idPedido,
      params,
      this.abortControllerPedido.signal,
    );

    if (response instanceof SuccessReponse) {
      if (isEmpty(response.data.productos)) {
        alertKit.warning({
          title: 'Venta',
          message: 'El pedido no tiene productos, ya que fue utilizado para la venta.',
        }, () => {
          this.clearView();
        });
        return;
      }

      this.handleSelectItemCliente(response.data.cliente);

      const detalles = response.data.productos.flatMap((producto, index) => {
        if ([TIPO_TRATAMIENTO_PRODUCTO_UNIDADES, TIPO_TRATAMIENTO_PRODUCTO_NINGUNO].includes(producto.idTipoTratamientoProducto)) {
          return this.addItemDetalle(
            producto,
            null,
            producto.cantidad,
            index + 1,
          );
        }

        if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_VALOR_MONETARIO) {
          return this.addItemDetalle(
            producto,
            producto.cantidad * producto.precio,
            null,
            index + 1,
          );
        }

        if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_A_GRANEL) {
          return this.addItemDetalle(
            producto,
            null,
            producto.cantidad,
            index + 1,
          );
        }

        return []; // En caso de que no entre en ninguna condición
      });

      this.setState({ pedido, detalleVenta: detalles, loading: false }, () => {
        this.updateReduxState();
        this.calculateTotal();
      });
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      this.setState({ loading: false }, () => {
        this.updateReduxState();
      });

      alertKit.warning({
        title: 'Venta',
        message: response.getMessage(),
      });
    }
  };

  //------------------------------------------------------------------------------------------
  // Modal de venta
  //------------------------------------------------------------------------------------------

  handleOpenVenta = () => {
    this.setState({ isOpenVenta: true });
  };

  handleCloseVenta = () => {
    this.setState({ isOpenVenta: false }, () => {
      this.updateReduxState();
    });
  };

  handleSeleccionarVenta = async (idVenta) => {
    this.handleCloseVenta();
    this.setState({
      loading: true,
      msgLoading: 'Obteniendos datos de la venta.',
      detalleVenta: [],
      cotizacion: null,
    });

    const params = {
      idVenta: idVenta,
      idAlmacen: this.state.idAlmacen,
    };

    const response = await forSaleVenta(
      params,
      this.abortControllerVenta.signal,
    );

    if (response instanceof SuccessReponse) {
      this.handleSelectItemCliente(response.data.cliente);

      const detalles = response.data.productos.flatMap((producto, index) => {
        if ([TIPO_TRATAMIENTO_PRODUCTO_UNIDADES, TIPO_TRATAMIENTO_PRODUCTO_NINGUNO].includes(producto.idTipoTratamientoProducto)) {
          return this.addItemDetalle(
            producto,
            null,
            producto.cantidad,
            index + 1,
          );
        }

        if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_VALOR_MONETARIO) {
          return this.addItemDetalle(
            producto,
            producto.cantidad * producto.precio,
            null,
            index + 1,
          );
        }

        if (producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_A_GRANEL) {
          return this.addItemDetalle(
            producto,
            null,
            producto.cantidad,
            index + 1,
          );
        }

        return []; // En caso de que no entre en ninguna condición
      });

      this.setState({ detalleVenta: detalles, loading: false }, () => {
        this.updateReduxState();
        this.calculateTotal();
      });
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      this.setState({ loading: false }, () => {
        this.updateReduxState();
      });

      alertKit.warning({
        title: 'Venta',
        message: response.getMessage(),
      });
    }
  };

  //------------------------------------------------------------------------------------------
  // Modal impresión
  //------------------------------------------------------------------------------------------

  handleOpenImpresion = (idVenta) => {
    this.setState({ isOpenImpresion: true, idVenta: idVenta });
  };

  handleCloseImpresion = async () => {
    this.setState({ isOpenImpresion: false });
  };

  handlePrinterTauriImpresion = (printerInfo, printerConfig) => {
    // 1. Capturar los datos antes de limpiar la vista
    const idVenta = this.state.idVenta;

    // 2. Limpiar y cerrar inmediatamente
    this.clearView();
    this.handleCloseImpresion();

    // 3. Despachar el trabajo de impresión
    this.props.printAsync({
      printerInfo,

      prepareCommands: async () => {
        const { success, data } = await documentsPdfVentaBlob({
          idVenta,
          size: printerConfig.paperSize,
          outputType: "png"
        });

        if (!success || !data) {
          throw new Error("No se pudo obtener el PDF de venta.");
        }

        const bytes = Array.from(new Uint8Array(data));

        const printerWidth = millimetersToDots(
          printerConfig.printableWidthMm,
          printerConfig.dpi
        );

        return [
          PrinterCommands.image(bytes, printerWidth, "atkinson", 100)
        ];
      }
    });
  };

  handlePrinterImpresion = async (size) => {
    const url = documentsPdfVentaUrl({
      idVenta: this.state.idVenta,
      size
    });

    pdfVisualizer.printer({
      printable: url,
      type: 'pdf',
      showModal: true,
      modalMessage: 'Recuperando documento...',
      onPrintDialogClose: () => {
        this.clearView();
        this.handleCloseImpresion();
      },
    });
  };

  //------------------------------------------------------------------------------------------
  // Modal cliente
  //------------------------------------------------------------------------------------------

  handleSelectTipoDocumento = (event) => {
    this.setState({ idTipoDocumento: event.target.value }, () => {
      this.updateReduxState();
    });
  };

  handleInputInformacion = (event) => {
    this.setState({ informacion: event.target.value }, () => {
      this.updateReduxState();
    });
  };

  handleInputNumeroCelular = (event) => {
    this.setState({ numeroCelular: event.target.value }, () => {
      this.updateReduxState();
    });
  };

  handleInputEmail = (event) => {
    this.setState({ email: event.target.value }, () => {
      this.updateReduxState();
    });
  };

  handleInputDireccion = (event) => {
    this.setState({ direccion: event.target.value }, () => {
      this.updateReduxState();
    });
  };

  handleGetApiReniec = async () => {
    if (this.state.numeroDocumento.length !== 8) {
      alertKit.warning({
        title: 'Venta',
        message: 'Para iniciar la busqueda en número dni debe tener 8 caracteres.',
      }, () => {
        this.refNumeroDocumento.current.focus();
      });
      return;
    }

    this.abortControllerCliente = new AbortController();

    this.setState({
      loadingCliente: true,
      msgLoadingCliente: 'Consultando número de DNI...',
    });

    const { success, data, message, type } = await getDni(
      this.state.numeroDocumento,
      this.abortControllerCliente.signal,
    );

    if (!success) {
      if (type === CANCELED) {

        alertKit.warning({
          title: "Persona",
          message: message,
        }, () => {
          this.setState({
            loadingCliente: false,
          });
          this.updateReduxState();
        });

        return;
      }

      alertKit.warning({
        title: "Persona",
        message: message,
      }, () => {
        this.setState({
          loadingCliente: false,
        }, () => {
          this.updateReduxState();
        });
      });

      return;
    }

    this.setState({
      numeroDocumento: convertNullText(data.dni),
      informacion:
        convertNullText(data.apellidoPaterno) +
        ' ' +
        convertNullText(data.apellidoMaterno) +
        ' ' +
        convertNullText(data.nombres),
      loadingCliente: false,
    }, () => {
      this.updateReduxState();
    });
  };

  handleGetApiSunat = async () => {
    if (this.state.numeroDocumento.length !== 11) {
      alertKit.warning({
        title: 'Venta',
        message: 'Para iniciar la busqueda en número ruc debe tener 11 caracteres.',
      }, () => {
        this.refNumeroDocumento.current.focus();
      });
      return;
    }

    this.abortControllerCliente = new AbortController();

    this.setState({
      loadingCliente: true,
      msgLoadingCliente: 'Consultando número de RUC...',
    });

    const { success, data, message, type } = await getRuc(
      this.state.numeroDocumento,
      this.abortControllerCliente.signal,
    );

    if (!success) {
      if (type === CANCELED) {
        this.setState({
          loadingCliente: false,
        });
        return;
      }

      alertKit.warning({
        title: "Persona",
        message: message,
      }, () => {
        this.setState({
          loadingCliente: false,
        }, () => {
          this.updateReduxState();
        });
      });

      return;
    }

    this.setState({
      numeroDocumento: convertNullText(data.ruc),
      informacion: convertNullText(data.razonSocial),
      direccion: convertNullText(data.direccion),
      loadingCliente: false,
    }, () => {
      this.updateReduxState();
    });
  };

  //------------------------------------------------------------------------------------------
  // Filtrar cliente
  //------------------------------------------------------------------------------------------

  handleClearInputCliente = () => {
    this.setState({
      clientes: [],
      cliente: null,
      idTipoDocumento: '',
      numeroDocumento: '',
      informacion: '',
      numeroCelular: '',
      email: '',
      direccion: '',
      nuevoCliente: null,
    }, () => {
      this.updateReduxState();
    });
  };

  handleFilterCliente = async (text) => {
    const searchWord = text;
    this.setState({ cliente: null, numeroDocumento: searchWord });

    if (isEmpty(searchWord)) {
      this.setState({ clientes: [] });
      return;
    }

    const params = {
      opcion: 1,
      filter: searchWord,
      cliente: true,
    };

    const clientes = await this.fetchFiltrarPersona(params);

    this.setState({
      clientes: clientes,
    });
  };

  handleSetValueCliente = (value) => {
    this.setState({
      numeroDocumento: value,
    });
  };

  handleSelectItemCliente = (value) => {
    this.refPersona.current.initialize(value.documento);
    this.setState({
      clientes: [],
      cliente: value,
      idTipoDocumento: value.idTipoDocumento,
      numeroDocumento: value.documento,
      informacion: value.informacion,
      numeroCelular: value.celular,
      email: value.email,
      direccion: value.direccion,
    }, () => {
      this.updateReduxState();
    });
  };

  //------------------------------------------------------------------------------------------
  // Opciones de configuración
  //------------------------------------------------------------------------------------------

  handleOpenOptions = () => {
    const invoice = document.getElementById(this.idSidebarConfiguration);
    invoice.classList.add('toggled');

    this.setState({
      cacheConfiguracion: {
        idImpuesto: this.state.idImpuesto,
        idMoneda: this.state.idMoneda,
        idAlmacen: this.state.idAlmacen,
        observacion: this.state.observacion,
        nota: this.state.nota,
      },
    });
  };

  handleCloseOptions = () => {
    const invoice = document.getElementById(this.idSidebarConfiguration);

    if (this.state.cacheConfiguracion) {
      this.setState({
        idImpuesto: this.state.cacheConfiguracion.idImpuesto,
        idMoneda: this.state.cacheConfiguracion.idMoneda,
        idAlmacen: this.state.cacheConfiguracion.idAlmacen,
        observacion: this.state.cacheConfiguracion.observacion,
        nota: this.state.cacheConfiguracion.nota,
      });
    }

    invoice.classList.remove('toggled');
  };

  handleSelectIdImpuesto = (event) => {
    this.setState({ idImpuesto: event.target.value });
  };

  handleSelectIdMoneda = (event) => {
    this.setState({ idMoneda: event.target.value });
  };

  handleSelectIdIdAlmacen = async (
    event,
    active = false,
    callback = function () { },
  ) => {
    this.setState({ idAlmacen: event.target.value }, () => {
      if (active) {
        this.reloadProductoPreferidos(callback);
      }
    });
  };

  handleInputObservacion = (event) => {
    this.setState({ observacion: event.target.value });
  };

  handleInputNota = (event) => {
    this.setState({ nota: event.target.value });
  };

  handleSaveOptions = () => {
    if (isEmpty(this.state.idImpuesto)) {
      alertKit.warning({
        title: 'Venta',
        message: 'Seleccione un impuesto.',
      }, () => {
        this.refImpuesto.current.focus();
      });

      return;
    }

    if (isEmpty(this.state.idMoneda)) {
      alertKit.warning({
        title: 'Venta',
        message: 'Seleccione una moneda.',
      }, () => {
        this.refMoneda.current.focus();
      });
      return;
    }

    if (isEmpty(this.state.idAlmacen)) {
      alertKit.warning({
        title: 'Venta',
        message: 'Seleccione un almacen.',
      }, () => {
        this.refAlmacen.current.focus();
      });
      return;
    }

    const detalleVenta = this.state.detalleVenta.map((item) => ({
      ...item,
      idImpuesto: this.state.idImpuesto,
    }));

    const moneda = this.state.monedas.find(
      (item) => item.idMoneda === this.state.idMoneda,
    );

    this.setState({
      idMoneda: moneda.idMoneda,
      codiso: moneda.codiso,
      detalleVenta,
    }, async () => {
      this.reloadProductoPreferidos();

      const invoice = document.getElementById(this.idSidebarConfiguration);
      invoice.classList.remove('toggled');
    });
  };

  //------------------------------------------------------------------------------------------
  // Eventos de la tabla
  //------------------------------------------------------------------------------------------
  handleKeyDownTable = (event) => {
    const table = this.refTable.current;
    if (!table) return;

    const children = Array.from(table.tBodies[0].children);
    if (children.length === 0) return;

    if (event.key === 'ArrowUp') {
      this.index = (this.index - 1 + children.length) % children.length;
      this.updateSelection(children);
      event.preventDefault();
    }

    if (event.key === 'ArrowDown') {
      this.index = (this.index + 1) % children.length;
      this.updateSelection(children);
      event.preventDefault();
    }

    if (event.key === 'Enter') {
      if (this.index >= 0) {
        this.handleOpenDatos();
        event.preventDefault();
        event.stopPropagation();
      }
    }
  };

  handleOnClick = async (event) => {
    const row = getRowCellIndex(event);

    if (!row) return;

    this.index = row.rowIndex;
    this.updateSelection(row.children);
  };

  handleOnDbClick = async (event) => {
    const row = getRowCellIndex(event);

    if (!row) return;

    this.index = row.rowIndex;
    this.updateSelection(row.children);

    if (row.cellIndex === 3) {
      this.handleOpenCantidad();
    }

    if (row.cellIndex === 4) {
      this.handleOpenDatos();
    }

    if (row.cellIndex === 5) {
      this.handleOpenPrecios();
    }
  };

  updateSelection = (children) => {
    children.forEach((row) => row.classList.remove('table-active'));

    const selectedChild = children[this.index];
    selectedChild.classList.add('table-active');
    selectedChild.scrollIntoView({ block: 'center' });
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

  generateBody() {
    const { detalleVenta, codiso } = this.state;
    return detalleVenta.map((producto, key) => {
      const cantidad =
        producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_NINGUNO
          ? producto.cantidad
          : producto.inventarios.reduce(
            (acc, current) => acc + current.cantidad,
            0,
          );

      return (
        <TableRow key={key} className="bg-white">
          <TableCell className="text-center">{producto.id}</TableCell>
          <TableCell className="text-center">
            <Button
              className="btn-outline-danger"
              onClick={() => this.handleRemoveItem(producto)}
            >
              <i className="bi bi-trash"></i>
            </Button>
          </TableCell>
          <TableCell className="text-center">
            <Image
              default={images.noImage}
              src={producto.imagen}
              alt={producto.nombreProducto}
              width={70}
            />
          </TableCell>
          <TableCell className="text-center">
            {producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_NINGUNO && (
              <p>{rounded(producto.cantidad)}</p>
            )}

            {(producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_UNIDADES ||
              producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_A_GRANEL) &&
              producto.inventarios.map((item, index) => (
                <div
                  key={index}
                  className={cn(
                    producto.inventarios.length - 1 !== index && "border-bottom mb-2"
                  )}
                >
                  <span>{item.almacen}</span>
                  <p className="my-1">{rounded(item.cantidad)}</p>
                </div>
              ))}

            {producto.idTipoTratamientoProducto === TIPO_TRATAMIENTO_PRODUCTO_VALOR_MONETARIO &&
              producto.inventarios.map((item, index) => (
                <div key={index}>
                  <span>{item.almacen}</span>
                  <p className="my-1">{rounded(item.cantidad)}</p>
                </div>
              ))}
            {/* {
              producto.idTipoTratamientoProducto === SERVICIO ?
                <span key={key}>{rounded(producto.cantidad)}</span>
                :
                producto.inventarios.map((inventario, key) => (
                  <span key={key}>{rounded(inventario.cantidad)}</span>
                ))
            } */}
          </TableCell>
          <TableCell className="text-left">
            {producto.codigo}
            <br />
            {producto.nombreProducto}
          </TableCell>
          <TableCell className="text-center">
            {formatCurrency(producto.precio, codiso)}
          </TableCell>
          <TableCell className="text-center">
            {formatCurrency(producto.precio * cantidad, codiso)}
          </TableCell>
        </TableRow>
      );
    });
  }

  render() {
    const tipoEntidad = this.state.tiposDocumentos.find((item) => item.idTipoDocumento === this.state.idTipoDocumento)?.tipoEntidad;

    return (
      <PosContainerWrapper className={'flex-column bg-white'}>
        <SpinnerView
          loading={this.state.loading}
          message={this.state.msgLoading}
        />

        <ModalTransaccion
          tipo={'Venta'}
          title={'Completar Venta'}
          isOpen={this.state.isOpenTerminal}
          idSucursal={this.state.idSucursal}
          codiso={this.state.codiso}
          importeTotal={this.state.importeTotal}
          onClose={this.handleCloseModalTerminal}
          handleProcessContado={this.handleProcessContado}
          handleProcessCredito={this.handleProcessCredito}
        />

        <ModalImpresion
          isOpen={this.state.isOpenImpresion}
          clear={this.clearView}

          handleClose={this.handleCloseImpresion}
          handlePrinter={this.handlePrinterTauriImpresion}
          handlePrinterA4={this.handlePrinterImpresion.bind(this, 'A4')}
          handlePrinter80MM={this.handlePrinterImpresion.bind(this, '80mm')}
          handlePrinter58MM={this.handlePrinterImpresion.bind(this, '58mm')}
        />

        <ModalProdcutos
          refModal={this.refModalProductos}
          isOpen={this.state.isOpenProductos}
          productos={this.props.productos}
          codiso={this.state.codiso}
          idSucursal={this.state.idSucursal}
          almacenes={this.state.almacenes}
          refAlmacen={this.refAlmacen}
          idAlmacen={this.state.idAlmacen}
          handleSelectIdIdAlmacen={this.handleSelectIdIdAlmacen}
          handleClose={this.handleCloseProductos}
          handleSeleccionar={this.handleAddItem}
        />

        <ModalVenta
          refModal={this.refModalVenta}
          isOpen={this.state.isOpenVenta}
          idSucursal={this.state.idSucursal}
          handleClose={this.handleCloseVenta}
          handleSeleccionar={this.handleSeleccionarVenta}
        />

        <ModalCotizacion
          refModal={this.refModalCotizacion}
          isOpen={this.state.isOpenCotizacion}
          idSucursal={this.state.idSucursal}
          handleClose={this.handleCloseCotizacion}
          handleSeleccionar={this.handleSeleccionarCotizacion}
        />

        <ModalPedido
          refModal={this.refModalPedido}
          isOpen={this.state.isOpenPedido}
          idSucursal={this.state.idSucursal}
          handleClose={this.handleClosePedido}
          handleSeleccionar={this.handleSeleccionarPedido}
        />

        <SidebarConfiguration
          menus={this.props.token.userToken.menus}
          idSidebarConfiguration={this.idSidebarConfiguration}
          impuestos={this.state.impuestos}
          refImpuesto={this.refImpuesto}
          idImpuesto={this.state.idImpuesto}
          handleSelectIdImpuesto={this.handleSelectIdImpuesto}
          monedas={this.state.monedas}
          refMoneda={this.refMoneda}
          idMoneda={this.state.idMoneda}
          handleSelectIdMoneda={this.handleSelectIdMoneda}
          almacenes={this.state.almacenes}
          refAlmacen={this.refAlmacen}
          idAlmacen={this.state.idAlmacen}
          handleSelectIdIdAlmacen={this.handleSelectIdIdAlmacen}
          refObservacion={this.refObservacion}
          observacion={this.state.observacion}
          handleInputObservacion={this.handleInputObservacion}
          refNota={this.refNota}
          nota={this.state.nota}
          handleInputNota={this.handleInputNota}
          handleSaveOptions={this.handleSaveOptions}
          handleCloseOptions={this.handleCloseOptions}
        />

        <ModalAgregar
          ref={this.refModalAgregar}
          isOpen={this.state.isOpenAgregar}
          detalleVenta={this.state.detalleVenta}
          onClose={this.handleCloseAgregar}
          handleAdd={this.handleSaveAgregar}
        />

        <ModalPrecios
          ref={this.refModalPrecios}
          isOpen={this.state.isOpenPrecios}
          onClose={this.handleClosePrecios}
          handleSave={this.handleSavePrecios}
        />

        <ModalCantidad
          ref={this.refModalCantidad}
          isOpen={this.state.isOpenCantidad}
          onClose={this.handleCloseCantidad}
          handleSave={this.handleSaveCantidad}
        />

        <ModalDatos
          ref={this.refModalDatos}
          isOpen={this.state.isOpenDatos}
          onClose={this.handleCloseDatos}
          handleSave={this.handleSaveDatos}
        />

        <ModalPresentacion
          ref={this.refModalPresentacion}
          isOpen={this.state.isOpenPresentacion}
          onClose={this.handleClosePresentacion}
          handleSave={this.handleSavePresentacion}
        />

        {/* Crear botone */}
        <ButtonsOpciones
          handleOpenProductos={this.handleOpenProductos}
          handleOpenPrecios={this.handleOpenPrecios}
          handleOpenCantidad={this.handleOpenCantidad}
          handleOpenDatos={this.handleOpenDatos}
          handleOpenPresentacion={this.handleOpenPresentacion}
          handleClearSale={this.handleClearSale}
          handleOpenPedido={this.handleOpenPedido}
          handleOpenVenta={this.handleOpenVenta}
          handleOpenCotizacion={this.handleOpenCotizacion}
          handleOpenOptions={this.handleOpenOptions}
        />

        {/* Cuerpo princiapl */}
        <div className="bg-white w-full h-full flex flex-col overflow-auto">
          <div className="flex w-full h-full p-3">
            {/* Lado izquierdo */}
            <div
              className="flex-[1_1_100%] w-full flex flex-col relative mr-1 overflow-auto border border-solid border-[#cbd5e1]"
            >
              <div className="mb-3 pl-3 pt-3 pr-3 pb-0">
                <div className="flex gap-2">
                  <div className="flex gap-2 items-center">
                    <img src={images.barcode} width={22} />
                    <p>CTRL+D</p>
                  </div>

                  <div className="flex-1">
                    <Input
                      className='w-full'
                      ref={this.redCodigoBarras}
                      value={this.state.codigoBarras}
                      onChange={this.handleInputCodigoBarras}
                      onKeyDown={this.handleOnKeyDownCodigoBarras}
                      placeholder="Ingrese el código de barras o clave alterna... "
                    />
                  </div>
                </div>
              </div>

              {isEmpty(this.state.detalleVenta) && (
                <div className="h-full pl-3 pr-3 pb-3">
                  <div
                    className="h-full flex flex-col items-center justify-center text-center"
                    style={{
                      border: '1px solid #cbd5e1',
                    }}
                  >
                    <img
                      src={images.basket}
                      className="mb-1"
                      alt="Icono de basket"
                    />
                    <span className="text-base">
                      Aquí verás los productos que elijas en tu próxima venta
                    </span>
                  </div>
                </div>
              )}

              {!isEmpty(this.state.detalleVenta) && (
                <div
                  className="h-full overflow-auto pt-0 pr-3 pb-3 pl-3"
                  onKeyDown={this.handleKeyDownTable}
                >
                  <Table
                    ref={this.refTable}
                    tabIndex="0"
                    onClick={this.handleOnClick}
                    onDoubleClick={this.handleOnDbClick}
                    className="table table-bordered table-hover table-sticky"
                  >
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-center" width="5%">
                          #
                        </TableHead>
                        <TableHead className="text-center" width="5%">
                          Quitar
                        </TableHead>
                        <TableHead className="text-center" width="5%">
                          Imagen
                        </TableHead>
                        <TableHead width="10%">Almacen/Cantidad</TableHead>
                        <TableHead width="20%">Descripción</TableHead>
                        <TableHead width="10%">Precio</TableHead>
                        {/* <th width="10%">Descuento</th> */}
                        <TableHead width="10%">Importe</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>{this.generateBody()}</TableBody>
                  </Table>
                </div>
              )}
            </div>

            {/* Lado derecho */}
            <div
              className="flex-[0_0_40%] max-w-[450px] border border-solid border-[#cbd5e1] flex flex-col relative ml-1 overflow-auto"
            >
              <SpinnerView
                loading={this.state.loadingCliente}
                message={this.state.msgLoadingCliente}
              >
                <div className="mt-2">
                  <Button
                    className="btn-danger"
                    onClick={() => {
                      if (this.abortControllerCliente) {
                        this.abortControllerCliente.abort();
                      }
                    }}
                  >
                    Cancelar petición <i className="fa fa-close"></i>
                  </Button>
                </div>
              </SpinnerView>

              <div>
                <Button
                  className={
                    'btn-primary btn-lg w-full !rounded-none'
                  }
                  onClick={this.handleOpenSale}
                >
                  <div className="flex items-center justify-between py-3">
                    <p className="text-lg">Cobrar (F1)</p>
                    <p className="text-lg">
                      {formatCurrency(this.state.importeTotal, this.state.codiso)}
                    </p>
                  </div>
                </Button>
              </div>

              <div className="p-2">
                <div className="flex items-center gap-3">
                  <div>
                    <img src={images.recibo} width={22} />
                  </div>
                  <Select
                    title="Comprobantes de venta"
                    ref={this.refComprobante}
                    value={this.state.idComprobante}
                    onChange={this.handleSelectComprobante}
                  >
                    <option value={''}>Tipos de comprobante</option>
                    {this.state.comprobantes.map((item, index) => (
                      <option key={index} value={item.idComprobante}>
                        {item.nombre} ({item.serie})
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="p-2">
                <div className="flex items-center gap-3">
                  <div>
                    <img src={images.options} width={22} />
                  </div>
                  <Select
                    value={this.state.idTipoDocumento}
                    ref={this.refIdTipoDocumento}
                    onChange={this.handleSelectTipoDocumento}
                  >
                    <option value={''}>Tipo de documento</option>
                    {
                      this.state.tiposDocumentos
                        .map((item, index) => (
                          <option key={index} value={item.idTipoDocumento}>
                            {item.nombre}
                          </option>
                        ))
                    }
                  </Select>
                </div>
              </div>

              <div className="p-2">
                <div className="flex items-center gap-3">
                  <div>
                    <img src={images.search_color} width={22} />
                  </div>
                  <div className="invoice-client w-100">
                    <SearchInput
                      ref={this.refPersona}
                      classNameContainer="position-relative"
                      placeholder={'N° de documento'}
                      refValue={this.refNumeroDocumento}
                      data={this.state.clientes}
                      handleClearInput={this.handleClearInputCliente}
                      handleFilter={this.handleFilterCliente}
                      handleSelectItem={this.handleSelectItemCliente}
                      handleSetValue={this.handleSetValueCliente}
                      customButton={
                        <>
                          {
                            tipoEntidad === JURIDICA ?
                              (
                                <Button
                                  className="btn-outline-secondary"
                                  title="Sunat"
                                  onClick={this.handleGetApiSunat}
                                >
                                  <img src={images.sunat} alt="Sunat" width="12" />
                                </Button>
                              )
                              :
                              (
                                <Button
                                  className="btn-outline-secondary"
                                  title="Reniec"
                                  onClick={this.handleGetApiReniec}
                                >
                                  <img
                                    src={images.reniec}
                                    alt="Reniec"
                                    width="12"
                                  />
                                </Button>
                              )
                          }
                        </>
                      }
                      renderItem={(value) => (
                        <>{value.documento + ' - ' + value.informacion}</>
                      )}
                    />
                  </div>
                </div>
              </div>

              <div className="p-2">
                <div className="flex items-center gap-3">
                  <div>
                    <img src={images.client} width={22} />
                  </div>
                  <Input
                    placeholder={
                      tipoEntidad === JURIDICA
                        ? 'Ingrese Razón Social'
                        : 'Ingrese Apellidos y Nombres'
                    }
                    ref={this.refInformacion}
                    value={this.state.informacion}
                    onChange={this.handleInputInformacion}
                  />
                </div>
              </div>

              <div className="p-2">
                <div className="flex items-center gap-3">
                  <div>
                    <img src={images.phone} width={22} />
                  </div>
                  <Input
                    placeholder="Ingrese el número de celular."
                    ref={this.refNumeroCelular}
                    value={this.state.numeroCelular}
                    onChange={this.handleInputNumeroCelular}
                    onKeyDown={keyNumberPhone}
                  />
                </div>
              </div>

              <div className="p-2">
                <div className="flex items-center gap-3">
                  <div>
                    <img src={images.email} width={22} />
                  </div>
                  <Input
                    placeholder="Ingrese su correo electrónico del cliente"
                    ref={this.refEmail}
                    value={this.state.email}
                    onChange={this.handleInputEmail}
                  />
                </div>
              </div>

              <div className="p-2">
                <div className="flex items-center gap-3">
                  <div>
                    <img src={images.directory} width={22} />
                  </div>
                  <Input
                    placeholder="Ingrese su dirección fiscal del cliente"
                    ref={this.refDireccion}
                    value={this.state.direccion}
                    onChange={this.handleInputDireccion}
                  />
                </div>
              </div>
              {this.generateTotals()}
            </div>
          </div>
        </div>

        {/* Crear mas instancias */}
        <div
          className="bg-white w-full flex relative"
          style={{ borderTop: '1px solid #cbd5e1', flex: '1 1 3.5rem' }}
        >
          <div className="px-3 flex items-center justify-center">
            {this.state.cotizacion && (
              <div className="flex items-center gap-2">
                <div className="flex items-center">
                  <img src={images.cotizacion} width={22} />
                  <span>COTIZACIÓN:</span>
                </div>

                <div>
                  <span>{this.state.cotizacion.serie}</span>-<span>{formatNumberWithZeros(this.state.cotizacion.numeracion)}</span>
                </div>
              </div>
            )}

            {this.state.pedido && (
              <div className="flex items-center gap-2">
                <div className="flex items-center">
                  <img src={images.invoice} width={22} />
                  <span>PEDIDO:</span>
                </div>

                <div>
                  <span>{this.state.pedido.serie}</span>-<span>{formatNumberWithZeros(this.state.pedido.numeracion)}</span>
                </div>
              </div>
            )}
          </div>
          {/* <div className='d-flex position-relative w-100 h-100' style={{ paddingRight: '4.4rem', }}> */}
          {/* <div className='d-flex position-relative'>
              <div className='d-flex position-relative align-items-center justify-content-center bg-white'
                style={{
                  borderTop: '2px solid #007bff',
                  borderRight: '1px solid #cbd5e1',
                  maxWidth: '13rem',
                  minWidth: '13rem',
                  padding: '0.2rem',
                }}>
                <div className='d-flex position-relative align-items-center' style={{ marginRight: '5px' }}>
                  <svg width="18" height="18" fill="#00b19d;" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
                    <path d="M 384,160 V 128 C 384,57.42 326.579,0 256,0 C 185.42,0 128,57.42 128,128 V 160 H 32 V 432 C 32,476.183 67.817,512 112,512 H 400 C 444.183,512 480,476.183 480,432 V 160 Z M 192,128 C 192,92.71 220.71,64 256,64 C 291.29,64 320,92.71 320,128 V 160 H 192 Z M 352,248 C 338.745,248 328,237.255 328,224 C 328,210.745 338.745,200 352,200 C 365.255,200 376,210.745 376,224 C 376,237.255 365.255,248 352,248 Z M 160,248 C 146.745,248 136,237.255 136,224 C 136,210.745 146.745,200 160,200 C 173.255,200 184,210.745 184,224 C 184,237.255 173.255,248 160,248 Z"></path>
                  </svg>
                </div>
                <div
                  style={{
                    color: '#474747',
                    fontSize: '0.9rem',
                    wordWrap: 'break-word',
                    wordBreak: 'break-word',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>Venta principal</div>
              </div>
              <Button
                className='bg-white'
                style={{ borderRight: '1px solid #cbd5e1', width: '4.4rem' }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M5.438 12.503v-2.001h5.621V5h1.942v5.502h5.562v2H13v5.56h-1.942v-5.56H5.438z">
                  </path>
                </svg>
              </Button>
            </div> */}
          {/* </div> */}
        </div>
      </PosContainerWrapper>
    );
  }
}

VentaCrearEscritorio.propTypes = {
  productos: PropTypes.array.isRequired,
  setProductosPreferidos: PropTypes.func.isRequired,
  productoPreferidoAsync: PropTypes.func.isRequired,
  printAsync: PropTypes.func,

  token: PropTypes.shape({
    userToken: PropTypes.shape({
      idUsuario: PropTypes.string.isRequired,
    }).isRequired,
    project: PropTypes.shape({
      idSucursal: PropTypes.string.isRequired,
    }).isRequired,
  }).isRequired,
  history: PropTypes.shape({
    goBack: PropTypes.func.isRequired,
  }).isRequired,
  ventaCrearClasico: PropTypes.shape({
    state: PropTypes.object,
    local: PropTypes.object,
  }),
  setVentaCrearClasico: PropTypes.func,
};

/**
 *
 * Método encargado de traer la información de redux
 */
const mapStateToProps = (state) => {
  return {
    token: state.principal,
    productos: state.productos.preferidos,
    ventaCrearClasico: state.ventas.ventaCrearClasico,
  };
};

const mapDispatchToProps = {
  productoPreferidoAsync,
  setProductosPreferidos,
  setVentaCrearClasico,
  printAsync
};

/**
 *
 * Método encargado de conectar con redux y exportar la clase
 */

const ConnectedVentaCrearEscritorio = connect(
  mapStateToProps,
  mapDispatchToProps,
)(VentaCrearEscritorio);

export default ConnectedVentaCrearEscritorio;
