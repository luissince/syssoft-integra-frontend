import React from 'react';
import {
  isEmpty,
  keyNumberFloat,
  rounded,
} from '../../../../../helper/utils.helper';
import PropTypes from 'prop-types';
import ContainerWrapper from '../../../../../components/Container';
import CustomComponent from '@/components/CustomComponent';
import SuccessReponse from '../../../../../model/class/response';
import ErrorResponse from '../../../../../model/class/error-response';
import {
  comboAlmacen,
  comboComprobante,
  comboMotivoTraslado,
  comboSucursal,
  createTraslado,
  filtrarAlmacenProducto,
} from '../../../../../network/rest/principal.network';
import { CANCELED } from '../../../../../model/types/types';
import { connect } from 'react-redux';
import SearchInput from '../../../../../components/SearchInput';
import Row from '../../../../../components/Row';
import Column from '../../../../../components/Column';
import Button from '../../../../../components/Button';
import Input from '../../../../../components/Input';
import Select from '../../../../../components/Select';
import { SpinnerView } from '../../../../../components/Spinner';
import Title from '../../../../../components/Title';
import RadioButton from '../../../../../components/RadioButton';
import Image from '../../../../../components/Image';
import { images } from '../../../../../helper';
import { TIPO_PRODUCTO_SERVICIO } from '../../../../../model/types/tipo-producto';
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
import { alertKit } from 'alert-kit';
import { TIPO_TRASLADO_ENTRE_ALMACENES, TIPO_TRASLADO_ENTRE_SUCURSALES } from '@/model/types/tipo-traslado';
import { COMPROBANTE_DE_INGRESO, TRASLADO } from '@/model/types/tipo-comprobante';

/**
 * Componente que representa una funcionalidad específica.
 * @extends CustomComponent
 */
class TrasladorCrear extends CustomComponent {
  /**
   * Inicializa un nuevo componente.
   * @param {Object} props - Las propiedades pasadas al componente.
   */
  constructor(props) {
    super(props);

    this.state = {
      // Atributos de carga
      initialLoad: true,
      initialMessage: 'Cargando datos...',

      // Atributos principales
      paso: 1,

      idComprobante: '',
      comprobantes: [],

      producto: null,
      cantidad: 0,
      costo: 0,

      productos: [],

      idTipoTraslado: '',

      idMotivoTraslado: '',
      motivoTraslado: [],

      idAlmacenOrigenInterno: '',
      idAlmacenDestinoInterno: '',

      almacenes: [],
      almacenesExterno: [],
      almacenesOrigenInterno: [],
      almacenesDestinoInterno: [],

      idAlmacenOrigenExterno: '',
      idSucursalExterno: '',
      idAlmacenDestinoExterno: '',

      observacion: 'S/N',

      sucursales: [],

      detalles: [],

      nombreMotivoAjuste: '',
      nombreAlmacenOrigenInterno: '',
      nombreAlmacenDestinoInterno: '',
      nombreAlmacenOriginExterno: '',
      nombreSucursalExterno: '',
      nombreAlmacenDestinoExterno: '',

      // Id principales
      idSucursal: this.props.token.project.idSucursal,
      idUsuario: this.props.token.userToken.idUsuario,
    };

    this.initial = { ...this.state };

    // Referencial al padre
    this.refTableBody = React.createRef();

    // Referencia del formulario principal
    this.refComprobante = React.createRef();

    this.refIdTipoTraslado = React.createRef();
    this.refIdMotivoTraslado = React.createRef();

    this.refIdAlmacen = React.createRef();

    this.refIdAlmacenOriginInterno = React.createRef();
    this.refIdAlmacenDesitnoInterno = React.createRef();

    this.refIdAlmacenOrigenExterno = React.createRef();
    this.refIdSucursalExterno = React.createRef();
    this.refIdAlmacenDestinoExterno = React.createRef();

    this.refProducto = React.createRef();
    this.refValueProducto = React.createRef();

    this.abortController = new AbortController();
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
    await this.loadingData();
  }

  componentWillUnmount() {
    this.abortController.abort();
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

  async loadingData() {
    const [comprobantes, almacenes, motivoTraslado, sucursales] = await Promise.all([
      this.fetchComprobante(TRASLADO),
      this.fetchComboAlmacen({ idSucursal: this.state.idSucursal }),
      this.fetchComboMotivoTraslado(),
      this.fetchComboSucursal(),
    ]);

    const comprobante = comprobantes.find((item) => item.preferida === 1);

    const newSucursal = sucursales.filter(
      (item) => item.idSucursal !== this.state.idSucursal,
    );

    await this.setStateAsync({
      comprobantes,
      almacenes,
      idComprobante: comprobante.idComprobante ?? '',
      motivoTraslado,
      sucursales: newSucursal,
      initialLoad: false,
    });
  }

  async fetchComprobante(tipo) {
    const params = {
      tipo: tipo,
      idSucursal: this.state.idSucursal,
    };

    const response = await comboComprobante(
      params,
      this.abortController.signal,
    );

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async fetchFiltrarProducto(params) {
    const response = await filtrarAlmacenProducto(params);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      return [];
    }
  }

  async fetchComboAlmacen(params) {
    const response = await comboAlmacen(params, this.abortController.signal);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async fetchComboMotivoTraslado() {
    const response = await comboMotivoTraslado(this.abortController.signal);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async fetchComboSucursal() {
    const response = await comboSucursal(this.abortController.signal);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  addProducto(producto) {
    const exists = this.state.detalles.find(
      (item) => item.idProducto === producto.idProducto,
    );

    if (exists) {
      alertKit.warning({
        title: 'Ajuste',
        message: 'El producto ya existe en la lista.',
      });
      return;
    }

    const data = {
      idProducto: producto.idProducto,
      codigo: producto.codigo,
      nombre: producto.nombre,
      imagen: producto.imagen,
      cantidad: '',
      actual: producto.cantidad,
      unidad: producto.unidad,
    };

    this.setState((prevState) => ({
      detalles: [...prevState.detalles, data],
    }));
  }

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

  handleSelectComprobante = (event) => {
    this.setState({ idComprobante: event.target.value });
  };

  //------------------------------------------------------------------------------------------
  // Filtrar producto
  //------------------------------------------------------------------------------------------

  handleClearInputProducto = () => {
    this.setState({
      productos: [],
      producto: null,
    });
  };

  handleFilterProducto = async (value) => {
    const searchWord = value;
    this.setState({ producto: null });

    if (isEmpty(searchWord)) {
      this.setState({ productos: [] });
      return;
    }

    const params = {
      idAlmacen:
        this.state.idTipoTraslado === TIPO_TRASLADO_ENTRE_ALMACENES
          ? this.state.idAlmacenOrigenInterno
          : this.state.idAlmacenOrigenExterno,
      filtrar: searchWord,
    };

    const productos = await this.fetchFiltrarProducto(params);

    // Filtrar productos por tipoProducto !== "SERVICIO"
    const filteredProductos = productos.filter(
      (item) => item.idTipoProducto !== TIPO_PRODUCTO_SERVICIO,
    );

    this.setState({
      productos: filteredProductos,
    });
  };

  handleSelectItemProducto = (value) => {
    this.refProducto.current.initialize(value.nombre);

    this.setState({
      producto: value,
      productos: [],
    }, () => {
      this.addProducto(value);
    });
  };

  handleOptionTipoTraslado = (event) => {
    this.setState({
      idTipoTraslado: event.target.value,
      almacenesOrigenInterno: this.state.almacenes,
    });
  };

  handleSelectMotivojuste = (event) => {
    this.setState({ idMotivoTraslado: event.target.value });
  };

  handleSelectAlmacenOrigenInterno = (event) => {
    const almacenesDestinoInterno = this.state.almacenesOrigenInterno.filter(
      (item) => item.idAlmacen !== event.target.value,
    );

    const idAlmacenDestinoInterno =
      almacenesDestinoInterno.length === 1
        ? almacenesDestinoInterno[0].idAlmacen
        : '';

    this.setState({
      idAlmacenOrigenInterno: event.target.value,
      idAlmacenDestinoInterno,
      almacenesDestinoInterno,
    });

    if (event.target.value === '') {
      this.refIdAlmacenDesitnoInterno.current.disabled = true;
    } else {
      this.refIdAlmacenDesitnoInterno.current.disabled = false;
    }
  };

  handleSelectAlmacenDestinoInterno = (event) => {
    this.setState({ idAlmacenDestinoInterno: event.target.value });
  };

  handleSelectAlmacenOrigenExterno = (event) => {
    this.setState({ idAlmacenOrigenExterno: event.target.value });
  };

  handleSelectSucursalExterno = async (event) => {
    this.setState({
      initialLoad: true,
      idSucursalExterno: event.target.value,
      idAlmacenDestinoExterno: '',
    });

    const params = {
      idSucursal: event.target.value,
    };

    const almacenes = await this.fetchComboAlmacen(params);

    this.setState({
      almacenesExterno: almacenes,
      initialLoad: false,
    });

    if (event.target.value === '') {
      this.refIdAlmacenDestinoExterno.current.disabled = true;
    } else {
      this.refIdAlmacenDestinoExterno.current.disabled = false;
    }
  };

  handleSelectAlmacenDestinoExterno = (event) => {
    this.setState({ idAlmacenDestinoExterno: event.target.value });
  };

  handleSiguiente = () => {
    if (isEmpty(this.state.idComprobante)) {
      alertKit.warning(
        {
          title: 'Traslado',
          message: 'Seleccione un comprobante.',
        },
        () => {
          this.refComprobante.current.focus();
        },
      );
      return;
    }

    if (isEmpty(this.state.idTipoTraslado)) {
      alertKit.warning(
        {
          title: 'Traslado',
          message: 'Seleccione el tipo de traslado.',
        },
        () => {
          this.refIdTipoTraslado.current.focus();
        },
      );
      return;
    }

    if (isEmpty(this.state.idMotivoTraslado)) {
      alertKit.warning(
        {
          title: 'Traslado',
          message: 'Seleccione el motivo traslado.',
        },
        () => {
          this.refIdMotivoTraslado.current.focus();
        },
      );
      return;
    }

    if (
      this.state.idTipoTraslado === TIPO_TRASLADO_ENTRE_ALMACENES &&
      isEmpty(this.state.idAlmacenOrigenInterno)
    ) {
      alertKit.warning(
        {
          title: 'Traslado',
          message: 'Seleccione el almacen origin.',
        },
        () => {
          this.refIdAlmacenOriginInterno.current.focus();
        },
      );
      return;
    }

    if (
      this.state.idTipoTraslado === TIPO_TRASLADO_ENTRE_ALMACENES &&
      isEmpty(this.state.idAlmacenDestinoInterno)
    ) {
      alertKit.warning(
        {
          title: 'Traslado',
          message: 'Seleccione el almacen destino.',
        },
        () => {
          this.refIdAlmacenDesitnoInterno.current.focus();
        },
      );
      return;
    }

    if (
      this.state.idTipoTraslado === 'TT0002' &&
      isEmpty(this.state.idAlmacenOrigenExterno)
    ) {
      alertKit.warning(
        {
          title: 'Traslado',
          message: 'Seleccione el almacen origin.',
        },
        () => {
          this.refIdAlmacenOrigenExterno.current.focus();
        },
      );
      return;
    }

    if (
      this.state.idTipoTraslado === 'TT0002' &&
      isEmpty(this.state.idSucursalExterno)
    ) {
      alertKit.warning(
        {
          title: 'Traslado',
          message: 'Seleccione la sucursal.',
        },
        () => {
          this.refIdSucursalExterno.current.focus();
        },
      );
      return;
    }

    if (
      this.state.idTipoTraslado === 'TT0002' &&
      isEmpty(this.state.idAlmacenDestinoExterno)
    ) {
      alertKit.warning(
        {
          title: 'Traslado',
          message: 'Seleccione el almacen destino.',
        },
        () => {
          this.refIdAlmacenDestinoExterno.current.focus();
        },
      );
      return;
    }

    if (this.state.idTipoTraslado === TIPO_TRASLADO_ENTRE_ALMACENES) {
      this.setState({
        nombreMotivoAjuste:
          this.refIdMotivoTraslado.current.options[
            this.refIdMotivoTraslado.current.selectedIndex
          ].innerText,
        nombreAlmacenOrigenInterno:
          this.refIdAlmacenOriginInterno.current.options[
            this.refIdAlmacenOriginInterno.current.selectedIndex
          ].innerText,
        nombreAlmacenDestinoInterno:
          this.refIdAlmacenDesitnoInterno.current.options[
            this.refIdAlmacenDesitnoInterno.current.selectedIndex
          ].innerText,
        paso: 2,
      });
    } else {
      this.setState({
        nombreMotivoAjuste:
          this.refIdMotivoTraslado.current.options[
            this.refIdMotivoTraslado.current.selectedIndex
          ].innerText,
        nombreAlmacenOriginExterno:
          this.refIdAlmacenOrigenExterno.current.options[
            this.refIdAlmacenOrigenExterno.current.selectedIndex
          ].innerText,
        nombreSucursalExterno:
          this.refIdSucursalExterno.current.options[
            this.refIdSucursalExterno.current.selectedIndex
          ].innerText,
        nombreAlmacenDestinoExterno:
          this.refIdAlmacenDestinoExterno.current.options[
            this.refIdAlmacenDestinoExterno.current.selectedIndex
          ].innerText,
        paso: 2,
      });
    }
  };

  handleInputObservacion = (event) => {
    this.setState({
      observacion: event.target.value,
    });
  };

  handleRemoveDetalle = (idProducto) => {
    const detalles = this.state.detalles.filter(
      (item) => item.idProducto !== idProducto,
    );
    this.setState({ detalles });
  };

  handleInputDetalle = (event, idProducto) => {
    const { value } = event.target;
    this.setState((prevState) => ({
      detalles: prevState.detalles.map((item) =>
        item.idProducto === idProducto ? { ...item, cantidad: value } : item,
      ),
    }));
  };

  handleFocusInputTable = (event, isLastRow) => {
    if (event.key === 'Enter' && !isLastRow) {
      const nextInput =
        event.target.parentElement.parentElement.nextElementSibling.querySelector(
          'input',
        );
      nextInput.focus();
    }
    if (event.key === 'Enter' && isLastRow) {
      const firstInput =
        event.target.parentElement.parentElement.parentElement.querySelector(
          'input',
        );
      firstInput.focus();
    }
  };


  //------------------------------------------------------------------------------------------
  // Acciones de proceso de registro
  //------------------------------------------------------------------------------------------
  handleSave = async () => {
    if (isEmpty(this.state.detalles)) {
      alertKit.warning({
        title: 'Traslado',
        message: 'Agregue productos en la lista para continuar.',
      }, () => {
        this.refValueProducto.current.focus();
      });
      return;
    }

    const accept = await alertKit.question({
      title: 'Traslado',
      message: '¿Está seguro de continuar?',
      acceptButton: {
        html: "<i class='fa fa-check'></i> Aceptar",
      },
      cancelButton: {
        html: "<i class='fa fa-close'></i> Cancelar",
      },
    });

    if (accept) {

      const idAlmacenOrigen = this.state.idTipoTraslado === TIPO_TRASLADO_ENTRE_ALMACENES
        ? this.state.idAlmacenOrigenInterno
        : this.state.idAlmacenOrigenExterno;

      const idAlmacenDestino = this.state.idTipoTraslado === TIPO_TRASLADO_ENTRE_ALMACENES
        ? this.state.idAlmacenDestinoInterno
        : this.state.idAlmacenDestinoExterno;

      const data = {
        idComprobante: this.state.idComprobante,
        idTipoTraslado: this.state.idTipoTraslado,
        idMotivoTraslado: this.state.idMotivoTraslado,
        idSucursalOrigen: this.state.idSucursal,
        idAlmacenOrigen: idAlmacenOrigen,
        idSucursalDestino: this.state.idSucursalExterno,
        idAlmacenDestino: idAlmacenDestino,
        observacion: this.state.observacion,
        idUsuario: this.state.idUsuario,

        detalles: this.state.detalles,
      };

      alertKit.loading({
        message: 'Procesando petición...',
      });

      const response = await createTraslado(data);

      if (response instanceof SuccessReponse) {
        alertKit.success({
          title: 'Traslado',
          message: response.data,
        }, () => {
          this.setState(this.initial, async () => {
            await this.loadingData();
            this.refIdTipoTraslado.current.focus();
          });
        });
      }

      if (response instanceof ErrorResponse) {
        if (response.getType() === CANCELED) return;

        alertKit.warning({
          title: 'Traslado',
          message: response.getMessage(),
        });
      }
    }
  };

  handleBack = () => {
    this.setState({
      detalles: [],
      paso: 1,
    });
  };

  handleClear = async () => {
    const accept = await alertKit.question({
      title: 'Traslado',
      message:
        '¿Está seguro de continuar, se va limpiar toda la información?',
      acceptButton: {
        html: "<i class='fa fa-check'></i> Aceptar",
      },
      cancelButton: {
        html: "<i class='fa fa-close'></i> Cancelar",
      },
    });

    if (accept) {
      this.setState(this.initial, async () => {
        await this.loadingData();
        this.refIdTipoTraslado.current.focus();
      });
    }
  };

  /*
    |--------------------------------------------------------------------------
    | Método de renderizado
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
    if (isEmpty(this.state.detalles)) {
      return (
        <TableRow>
          <TableCell className="text-center" colSpan="7">
            ¡No hay datos para mostrar!
          </TableCell>
        </TableRow>
      );
    }

    return this.state.detalles.map((item, index) => {
      const isLastRow = index === this.state.detalles.length - 1;

      const cantidad = Number(item.cantidad);

      const diferencia = item.actual - cantidad;

      return (
        <TableRow key={index}>
          <TableCell>
            <Button
              className="btn-outline-danger btn-sm"
              title="Anular"
              onClick={() => this.handleRemoveDetalle(item.idProducto)}
            >
              <i className="bi bi-trash"></i>
            </Button>
          </TableCell>
          <TableCell className="text-center">
            <Image
              default={images.noImage}
              src={item.imagen}
              alt={item.nombre}
              width={70}
            />
          </TableCell>
          <TableCell>
            {item.codigo}
            <br />
            {item.nombre}
          </TableCell>
          <TableCell>
            <Input
              value={item.cantidad}
              placeholder="0"
              onChange={(event) =>
                this.handleInputDetalle(event, item.idProducto)
              }
              onKeyDown={keyNumberFloat}
              onKeyUp={(event) =>
                this.handleFocusInputTable(event, isLastRow)
              }
            />
          </TableCell>
          <TableCell className={`${diferencia <= 0 ? 'text-danger' : ''}`}>
            {rounded(diferencia)}
          </TableCell>
          <TableCell>
            {rounded(cantidad)}
          </TableCell>
          <TableCell>{item.unidad}</TableCell>
        </TableRow>
      );
    });
  }

  render() {
    return (
      <ContainerWrapper>
        <SpinnerView
          loading={this.state.initialLoad}
          message={this.state.initialMessage}
        />

        <Title
          title="Traslado"
          subTitle="CREAR"
          handleGoBack={() => this.props.history.goBack()}
        />

        {/* Condición para renderizar contenido específico según el estado 'paso' */}
        {this.state.paso === 1 && (
          <>
            {/* Mensaje y opciones para el primer paso */}
            <div className="mb-3">
              <p>
                <i className="bi bi-card-list"></i> Defína alguna opciones
                antes de continuar.
              </p>
            </div>

            {/* Comprobante */}
            <div className="mb-3">
              <Select
                group={true}
                label="Comprobante:"
                ref={this.refComprobante}
                value={this.state.idComprobante}
                onChange={this.handleSelectComprobante}
              >
                <option value="">-- Comprobantes --</option>
                {this.state.comprobantes.map((item, index) => (
                  <option key={index} value={item.idComprobante}>
                    {item.nombre + ' (' + item.serie + ')'}
                  </option>
                ))}
              </Select>
            </div>

            {/* Selección del tipo de traslado */}
            <div className="mb-3">
              <label>Seleccione el tipo de traslado:</label>

              <RadioButton
                ref={this.refIdTipoTraslado}
                id={TIPO_TRASLADO_ENTRE_ALMACENES}
                value={TIPO_TRASLADO_ENTRE_ALMACENES}
                name="ckTipoTraslado"
                checked={this.state.idTipoTraslado === TIPO_TRASLADO_ENTRE_ALMACENES}
                onChange={this.handleOptionTipoTraslado}
              >
                Entre almacenes
              </RadioButton>

              <RadioButton
                id={TIPO_TRASLADO_ENTRE_SUCURSALES}
                value={TIPO_TRASLADO_ENTRE_SUCURSALES}
                name="ckTipoTraslado"
                checked={this.state.idTipoTraslado === TIPO_TRASLADO_ENTRE_SUCURSALES}
                onChange={this.handleOptionTipoTraslado}
              >
                Entre sucursales
              </RadioButton>
            </div>

            {/* Selección el motivo de traslado */}
            <div className="mb-3">
              <Select
                label={'Seleccione el motivo del traslado:'}
                ref={this.refIdMotivoTraslado}
                value={this.state.idMotivoTraslado}
                onChange={this.handleSelectMotivojuste}
              >
                <option value="">-- Motivo traslado --</option>
                {this.state.motivoTraslado.map((item, index) => (
                  <option key={index} value={item.idMotivoTraslado}>
                    {item.nombre}
                  </option>
                ))}
              </Select>
            </div>

            {
              // Verificar si el tipo de ajuste es 'TT0001'
              this.state.idTipoTraslado === TIPO_TRASLADO_ENTRE_ALMACENES && (
                <>
                  {/* Selección el almacen de origen */}
                  <div className="mb-3">
                    <Select
                      label={'Seleccione el almacen de origen:'}
                      ref={this.refIdAlmacenOriginInterno}
                      value={this.state.idAlmacenOrigenInterno}
                      onChange={this.handleSelectAlmacenOrigenInterno}
                    >
                      <option value="">-- Almacen --</option>
                      {this.state.almacenesOrigenInterno.map(
                        (item, index) => {
                          return (
                            <option key={index} value={item.idAlmacen}>
                              {item.nombre}
                            </option>
                          );
                        },
                      )}
                    </Select>
                  </div>

                  {/* Selección el almacen de destino */}
                  <div className="mb-3">
                    <Select
                      label={'Seleccione el almacen de destino:'}
                      ref={this.refIdAlmacenDesitnoInterno}
                      value={this.state.idAlmacenDestinoInterno}
                      onChange={this.handleSelectAlmacenDestinoInterno}
                      disabled
                    >
                      <option value="">-- Almacen --</option>
                      {this.state.almacenesDestinoInterno.map(
                        (item, index) => {
                          return (
                            <option key={index} value={item.idAlmacen}>
                              {item.nombre}
                            </option>
                          );
                        },
                      )}
                    </Select>
                  </div>
                </>
              )
            }

            {
              // Verificar si el tipo de ajuste es 'TT0002'
              this.state.idTipoTraslado === TIPO_TRASLADO_ENTRE_SUCURSALES && (
                <>
                  <div className="mb-3">
                    <p>
                      <i className="bi bi-arrow-bar-down"></i> Almacen de
                      origin
                    </p>
                  </div>

                  {/* Selección el almacen de origen */}
                  <div className="mb-3">
                    <Select
                      label={'Seleccione el almacen:'}
                      ref={this.refIdAlmacenOrigenExterno}
                      value={this.state.idAlmacenOrigenExterno}
                      onChange={this.handleSelectAlmacenOrigenExterno}
                    >
                      <option value="">-- Almacen --</option>
                      {this.state.almacenes.map((item, index) => (
                        <option key={index} value={item.idAlmacen}>
                          {item.nombre}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="mb-3">
                    <p>
                      <i className="bi bi-arrow-bar-right"></i> Sucural y
                      almacen de destino
                    </p>
                  </div>

                  {/* Selección la sucursal */}
                  <div className="mb-3">
                    <Select
                      label={'Seleccione la sucursal:'}
                      ref={this.refIdSucursalExterno}
                      value={this.state.idSucursalExterno}
                      onChange={this.handleSelectSucursalExterno}
                    >
                      <option value="">-- Sucursal --</option>
                      {this.state.sucursales.map((item, index) => (
                        <option key={index} value={item.idSucursal}>
                          {item.nombre}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="mb-3">
                    <Select
                      label={'Seleccione el almacen:'}
                      ref={this.refIdAlmacenDestinoExterno}
                      value={this.state.idAlmacenDestinoExterno}
                      onChange={this.handleSelectAlmacenDestinoExterno}
                      disabled
                    >
                      <option value="">-- Almacen --</option>
                      {this.state.almacenesExterno.map((item, index) => (
                        <option key={index} value={item.idAlmacen}>
                          {item.nombre}
                        </option>
                      ))}
                    </Select>
                  </div>
                </>
              )
            }

            {/* Botones de navegación */}
            <div className="flex flex-col md:flex-row gap-3">
              <Button className="btn-info" onClick={this.handleSiguiente}>
                <i className="fa fa-arrow-right"></i> Siguiente
              </Button>
              <Button
                className="btn-outline-danger"
                onClick={() => this.props.history.goBack()}
              >
                <i className="fa fa-close"></i> Cancelar
              </Button>
            </div>
          </>
        )}

        {/* Condición para renderizar contenido específico según el estado 'paso' */}
        {this.state.paso === 2 && (
          <>
            <div className="mb-3">
              <TableResponsive>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="table-secondary w-20 p-1 font-weight-normal ">
                        Tipo de Traslado:
                      </TableHead>
                      <TableHead className="table-light border-bottom w-75 pl-2 pr-2 pt-1 pb-1 font-weight-normal">
                        {this.state.idTipoTraslado === TIPO_TRASLADO_ENTRE_ALMACENES ? (
                          <span>Entre almacenes</span>
                        ) : (
                          <span>Entre sucursales</span>
                        )}
                      </TableHead>
                    </TableRow>
                    {this.state.idTipoTraslado === TIPO_TRASLADO_ENTRE_ALMACENES && (
                      <>
                        <TableRow>
                          <TableHead className="table-secondary w-20 p-1 font-weight-normal ">
                            Motivo ajuste:
                          </TableHead>
                          <TableHead className="table-light border-bottom w-75 pl-2 pr-2 pt-1 pb-1 font-weight-normal">
                            {this.state.nombreMotivoAjuste}
                          </TableHead>
                        </TableRow>

                        <TableRow>
                          <TableHead className="table-secondary w-20 p-1 font-weight-normal ">
                            Almacen de Origen:
                          </TableHead>
                          <TableHead className="table-light border-bottom w-75 pl-2 pr-2 pt-1 pb-1 font-weight-normal">
                            {this.state.nombreAlmacenOrigenInterno}
                          </TableHead>
                        </TableRow>

                        <TableRow>
                          <TableHead className="table-secondary w-20 p-1 font-weight-normal ">
                            Almacen de Destino:
                          </TableHead>
                          <TableHead className="table-light border-bottom w-75 pl-2 pr-2 pt-1 pb-1 font-weight-normal">
                            {this.state.nombreAlmacenDestinoInterno}
                          </TableHead>
                        </TableRow>
                      </>
                    )}
                    {this.state.idTipoTraslado === 'TT0002' && (
                      <>
                        <TableRow>
                          <TableHead className="table-secondary w-20 p-1 font-weight-normal ">
                            Almacen de Origen:
                          </TableHead>
                          <TableHead className="table-light border-bottom w-75 pl-2 pr-2 pt-1 pb-1 font-weight-normal">
                            {this.state.nombreAlmacenOriginExterno}
                          </TableHead>
                        </TableRow>

                        <TableRow>
                          <TableHead className="table-secondary w-20 p-1 font-weight-normal ">
                            Sucursal de Destino:
                          </TableHead>
                          <TableHead className="table-light border-bottom w-75 pl-2 pr-2 pt-1 pb-1 font-weight-normal">
                            {this.state.nombreSucursalExterno}
                          </TableHead>
                        </TableRow>

                        <TableRow>
                          <TableHead className="table-secondary w-20 p-1 font-weight-normal ">
                            Almacen de Destino:
                          </TableHead>
                          <TableHead className="table-light border-bottom w-75 pl-2 pr-2 pt-1 pb-1 font-weight-normal">
                            {this.state.nombreAlmacenDestinoExterno}
                          </TableHead>
                        </TableRow>
                      </>
                    )}
                  </TableHeader>
                </Table>
              </TableResponsive>
            </div>

            <div className="mb-3">
              <SearchInput
                ref={this.refProducto}
                autoFocus={true}
                label={'Filtrar por el código o nombre del producto:'}
                placeholder="Filtrar productos..."
                refValue={this.refValueProducto}
                data={this.state.productos}
                handleClearInput={this.handleClearInputProducto}
                handleFilter={this.handleFilterProducto}
                handleSelectItem={this.handleSelectItemProducto}
                renderItem={(value) => (
                  <div className="d-flex align-items-center">
                    <Image
                      default={images.noImage}
                      src={value.imagen}
                      alt={value.nombre}
                      width={60}
                    />

                    <div className="ml-2">
                      {value.codigo}
                      <br />
                      {value.nombre} <small>({value.categoria})</small>
                    </div>
                  </div>
                )}
              />
            </div>

            <div className="mb-3">
              <Input
                label={"Ingrese alguna descripción para saber el motivo del traslado:"}
                placeholder="Ingrese una observación"
                value={this.state.observacion}
                onChange={this.handleInputObservacion}
              />
            </div>

            <div className="mb-3">
              <TableResponsive>
                <TableTitle>Lista de productos:</TableTitle>
                <Table className="table-striped table-bordered rounded">
                  <TableHeader>
                    <TableRow>
                      <TableHead width="5%">Quitar</TableHead>
                      <TableHead width="10%">Imagen</TableHead>
                      <TableHead width="30%">Clave/Nombre</TableHead>
                      <TableHead width="15%">Cantidad</TableHead>
                      <TableHead width="15%">Almacen Origen</TableHead>
                      <TableHead width="15%">Almacen Destino</TableHead>
                      <TableHead width="15%">Medida</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody ref={this.refTableBody}>
                    {this.generateBody()}
                  </TableBody>
                </Table>
              </TableResponsive>
            </div>

            {/* Sección de botones de acción */}

            <div className="flex flex-col md:flex-row gap-3">
              <Button className="btn-success" onClick={this.handleSave}>
                <i className="fa fa-save"></i> Guardar
              </Button>
              <Button className="btn-outline-light" onClick={this.handleBack}>
                <i className="fa fa-arrow-left"></i> Atras
              </Button>
              <Button
                className="btn-outline-light"
                onClick={this.handleClear}
              >
                <i className="fa fa-refresh"></i> Limpiar
              </Button>
              <Button
                className="btn-outline-danger"
                onClick={() => this.props.history.goBack()}
              >
                <i className="fa fa-close"></i> Cancelar
              </Button>
            </div>
          </>
        )}
      </ContainerWrapper>
    );
  }
}

/**
 *
 * Método encargado de traer la información de redux
 */
const mapStateToProps = (state) => {
  return {
    token: state.principal,
  };
};

TrasladorCrear.propTypes = {
  token: PropTypes.shape({
    project: PropTypes.shape({
      idSucursal: PropTypes.string,
    }),
    userToken: PropTypes.shape({
      idUsuario: PropTypes.string,
    }),
  }),
  history: PropTypes.shape({
    goBack: PropTypes.func,
  }),
};

/**
 *
 * Método encargado de conectar con redux y exportar la clase
 */

const ConnectedAjusteCrear = connect(mapStateToProps, null)(TrasladorCrear);

export default ConnectedAjusteCrear;
