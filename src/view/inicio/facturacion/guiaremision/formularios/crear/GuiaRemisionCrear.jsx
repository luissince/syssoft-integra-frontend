import React from 'react';
import ContainerWrapper from '../../../../../../components/Container';
import CustomComponent from '@/components/CustomComponent';
import {
  currentDate,
  isEmpty,
  isNumeric,
} from '../../../../../../helper/utils.helper';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import {
  comboComprobante,
  comboMotivoTraslado,
  comboTipoPeso,
  createGuiaRemision,
  getPdfGuiaRemision,
  filtrarPersona,
  filtrarVehiculo,
  getDefaultVehiculo,
  getIdSucursal,
  getPreferidoPersona,
  getShippingGuideTraslado,
  getUbigeo,
  getShippingGuideVenta,
  filterVenta,
  getDetailsShippingGuideVenta,
  getDetailsShippingGuideTraslado,
  filterTraslado,
} from '../../../../../../network/rest/principal.network';
import SuccessReponse from '../../../../../../model/class/response';
import ErrorResponse from '../../../../../../model/class/error-response';
import { CANCELED } from '../../../../../../model/types/types';
import { GUIA_DE_REMISION } from '../../../../../../model/types/tipo-comprobante';
import { SpinnerView } from '../../../../../../components/Spinner';
import Title from '../../../../../../components/Title';
import Button from '../../../../../../components/Button';
import { ModalImpresion } from '../../../../../../components/MultiModal';
import { alertKit } from 'alert-kit';
import pdfVisualizer from 'pdf-visualizer';
import { MOTIVO_TRASLADO } from '@/model/types/motivo-traslado';
import { MODALIDAD_TRASLADO } from '@/model/types/modalidad-traslado';
import Form from '../components/Form';

/**
 * Componente que representa una funcionalidad específica.
 * @extends CustomComponent
 */
class GuiaRemisionCrear extends CustomComponent {
  /**
   *
   * Constructor
   */
  constructor(props) {
    super(props);

    this.state = {
      // Atributos de carga
      loading: true,
      msgLoading: 'Cargando datos...',

      // Atributos principales
      idGuiaRemision: '',
      idComprobante: '',
      idModalidadTraslado: MODALIDAD_TRASLADO.TRANSPORTE_PUBLICO,
      idMotivoTraslado: '',
      fechaTraslado: currentDate(),
      idTipoPeso: '',
      peso: '',

      codigoAnexoPartida: '',
      direccionPartida: '',
      idUbigeoPartida: 0,

      codigoAnexoLlegada: '',
      direccionLlegada: '',
      idUbigeoLlegada: 0,

      cliente: '',
      disabledPublica: true,
      disabledPrivado: false,

      detalles: [],

      // Lista de datos
      comprobantes: [],
      motivoTraslado: [],
      tipoPeso: [],

      // Filtrar venta
      venta: null,
      ventas: [],

      // Filtrar traslado
      traslado: null,
      traslados: [],

      // Filtrar persona
      persona: null,
      personas: [],

      // Filtrar vehículo
      vehiculo: null,
      vehiculos: [],

      // Filtrar conductor
      conductor: null,
      conductores: [],

      // Filtrar conductor publico
      conductorPublico: null,
      conductoresPublico: [],

      // Filtrar ubigeo partida
      ubigeosPartida: [],

      // Filtrar ubigeo llegada
      ubigeosLlegada: [],

      // Atributos del modal impresión
      isOpenImpresion: false,

      idSucursal: this.props.token.project.idSucursal,
      idUsuario: this.props.token.userToken.idUsuario,
    };

    this.initial = { ...this.state };

    // Referencia de los atributos principales
    this.refComprobante = React.createRef();
    this.refMotivoTraslado = React.createRef();
    this.refTipoPeso = React.createRef();
    this.refPeso = React.createRef();

    this.refCodigoAnexoPartida = React.createRef();
    this.refCodigoAnexoLlegada = React.createRef();

    this.refDireccionPartida = React.createRef();
    this.refDireccionLlegada = React.createRef();

    // Filtrar venta
    this.refVenta = React.createRef();
    this.refFiltrarVenta = React.createRef();

    // Filtrar traslado
    this.refTraslado = React.createRef();
    this.refFiltrarTraslado = React.createRef();

    // Filtrar persona
    this.refPersona = React.createRef();
    this.refFiltrarPersona = React.createRef();

    // Filtrar vehículo
    this.refVehiculo = React.createRef();
    this.refFiltrarVehiculo = React.createRef();

    // Filtrar conductor
    this.refConductor = React.createRef();
    this.refFiltrarConductor = React.createRef();

    // Filtrar conductor publico
    this.refConductorPublico = React.createRef();
    this.refFiltrarConductorPublico = React.createRef();

    // Filtrar ubigeo partida
    this.refUbigeoPartida = React.createRef();
    this.refFiltrarUbigeoPartida = React.createRef();

    // Filtrar ubigeo llegada
    this.refUbigeoLlegada = React.createRef();
    this.refFiltrarUbigeoLlegada = React.createRef();

    //Anular las peticiones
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
    await this.loadData();

    const { state } = this.props.location;

    if (state) {
      // En caso es venta
      if (state.idVenta) {
        this.loadVenta(state);
      }

      // En caso es traslado
      if (state.idTraslado) {
        this.loadTraslado(state);
      }
    }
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

  loadData = async () => {
    const [
      comprobantes,
      motivoTraslado,
      tipoPeso,
      sucursal,
      vehiculo,
      conductor,
    ] = await Promise.all([
      this.fetchComprobante(GUIA_DE_REMISION),
      this.fetchComboMotivoTraslado(),
      this.fetchComboTipoPeso(),
      this.fetchObtenerSucursal(),
      this.fetchDefaultVehiculo(),
      this.fetchPersonaPredeterminado({ conductor: '1' }),
    ]);

    const ubigeo = {
      idUbigeo: sucursal.idUbigeo,
      departamento: sucursal.departamento,
      provincia: sucursal.provincia,
      distrito: sucursal.distrito,
      ubigeo: sucursal.ubigeo,
    };

    this.setState({
      comprobantes,
      idComprobante:
        comprobantes.length === 1 ? comprobantes[0].idComprobante : '',
      motivoTraslado,
      tipoPeso,
      codigoAnexoPartida: sucursal.codigoAnexo,
      direccionPartida: sucursal.direccion,
      vehiculo: vehiculo ?? null,
      conductor: conductor ?? null,
      loading: false,
    }, () => {
      if (vehiculo) {
        this.refVehiculo.current.initialize(
          `${vehiculo.marca}-${vehiculo.numeroPlaca}`,
        );
      }

      if (conductor) {
        this.refConductor.current.initialize(
          `${conductor.documento}, ${conductor.informacion}`,
        );
      }

      this.handleSelectItemUbigeoPartido(ubigeo);
    });
  };

  loadVenta = async ({ idVenta, idMotivoTraslado = null, filtrar = true }) => {
    if (!filtrar) {
      return;
    }

    this.setState({
      loading: true,
    });

    const venta = await getShippingGuideVenta(idVenta);

    if (!venta.success) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: venta.message,
      }, () => {
        this.handleGoBack();
      });
      return;
    }

    const detalles = await getDetailsShippingGuideVenta(idVenta);

    if (!detalles.success) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: detalles.message,
      }, () => {
        this.handleGoBack();
      });
      return;
    }

    if (idMotivoTraslado) {
      this.setState({
        idMotivoTraslado: idMotivoTraslado
      });
    }

    const comprobante = {
      idVenta: venta.data.idVenta,
      comprobante: {
        idComprobante: venta.data.idComprobante,
        nombre: venta.data.nombreComprobante,
        numeracion: venta.data.numeracion,
        serie: venta.data.serie,
      }
    }

    const ubigeo = {
      idUbigeo: venta.data.idUbigeo,
      departamento: venta.data.departamento,
      provincia: venta.data.provincia,
      distrito: venta.data.distrito,
      ubigeo: venta.data.ubigeo,
    };

    const persona = {
      idPersona: venta.data.idPersona,
      idTipoDocumento: venta.data.idTipoDocumento,
      documento: venta.data.documento,
      informacion: venta.data.informacion,
      direccion: venta.data.direccion,
    }

    this.setState({
      venta: venta.data,
      detalles: detalles.data,
      direccionLlegada: venta.data.direccion,
      loading: false,
    }, () => {
      this.handleSelectItemUbigeoLlegada(ubigeo);
      this.handleSelectItemPersona(persona);
      this.handleSelectItemVenta(comprobante, false);
    });
  }

  loadTraslado = async ({ idTraslado, idMotivoTraslado = null, filtrar = true }) => {
    if (!filtrar) {
      return;
    }

    this.setState({
      loading: true,
    });

    const traslado = await getShippingGuideTraslado(idTraslado);

    if (!traslado.success) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: traslado.message,
      }, () => {
        this.handleGoBack();
      });
      return;
    }

    const detalles = await getDetailsShippingGuideTraslado(idTraslado);

    if (!detalles.success) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: detalles.message,
      }, () => {
        this.handleGoBack();
      });
      return;
    }

    if (idMotivoTraslado) {
      this.setState({
        idMotivoTraslado: idMotivoTraslado
      });
    }

    const comprobante = {
      idTraslado: traslado.data.idTraslado,
      comprobante: {
        idComprobante: traslado.data.idComprobante,
        nombre: traslado.data.nombreComprobante,
        numeracion: traslado.data.numeracion,
        serie: traslado.data.serie,
      }
    }

    this.setState({
      codigoAnexoPartida: traslado.data.codigoAnexoPartida,
      direccionPartida: traslado.data.direccionPartida
    });
    this.handleSelectItemUbigeoPartido({
      idUbigeo: traslado.data.idUbigeoPartida,
      departamento: traslado.data.departamentoPartida,
      provincia: traslado.data.provinciaPartida,
      distrito: traslado.data.distritoPartida,
      ubigeo: traslado.data.ubigeoPartida,
    });

    this.setState({
      codigoAnexoLlegada: traslado.data.codigoAnexoLlegada,
      direccionLlegada: traslado.data.direccionLlegada
    });
    this.handleSelectItemUbigeoLlegada({
      idUbigeo: traslado.data.idUbigeoLlegada,
      departamento: traslado.data.departamentoLlegada,
      provincia: traslado.data.provinciaLlegada,
      distrito: traslado.data.distritoLlegada,
      ubigeo: traslado.data.ubigeoLlegada,
    });

    this.setState({
      traslado: traslado.data,
      detalles: detalles.data,
      loading: false,
    }, () => {
      this.handleSelectItemTraslado(comprobante, false)
    });
  }

  //------------------------------------------------------------------------------------------
  // Peticiones HTTP
  //------------------------------------------------------------------------------------------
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

  async fetchComboMotivoTraslado(params) {
    const response = await comboMotivoTraslado(this.abortController.signal);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async fetchComboTipoPeso(params) {
    const response = await comboTipoPeso(this.abortController.signal);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async fetchFiltrarVehiculo(params) {
    const response = await filtrarVehiculo(params, this.abortController.signal);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async fetchFiltrarConductor(params) {
    const response = await filtrarPersona(params);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      return [];
    }
  }

  async fetchFiltrarUbigeo(params) {
    const response = await getUbigeo(params);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      return [];
    }
  }

  async fetchObtenerSucursal() {
    const params = {
      idSucursal: this.state.idSucursal,
    };

    const response = await getIdSucursal(params);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      return [];
    }
  }

  async fetchDefaultVehiculo() {
    const response = await getDefaultVehiculo();

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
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

  clearView = () => {
    this.setState(this.initial, async () => {
      await this.refVenta.current?.restart();
      await this.refTraslado.current?.restart();
      await this.refPersona.current?.restart();
      await this.refVehiculo.current?.restart();
      await this.refConductor.current?.restart();
      await this.refConductorPublico.current?.restart();
      await this.refUbigeoPartida.current?.restart();
      await this.refUbigeoLlegada.current?.restart();
      await this.loadData();
      this.refMotivoTraslado.current.focus();
    });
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

  handleSelectComprobante = (event) => {
    this.setState({ idComprobante: event.target.value });
  };

  handleInputModalidadTraslado = (event) => {
    this.setState({ idModalidadTraslado: event.target.value }, () => {
      if (event.target.value === MODALIDAD_TRASLADO.TRANSPORTE_PUBLICO) {
        this.setState({
          disabledPublica: true,
          disabledPrivado: false,
        });
      } else {
        this.setState({
          disabledPublica: false,
          disabledPrivado: true,
        });
      }
    });
  };

  handleSelectMotivoTraslado = (event) => {
    this.setState({ idMotivoTraslado: event.target.value });
  };

  handleInputFechaTraslado = (event) => {
    this.setState({ fechaTraslado: event.target.value });
  };

  handleSelectTipoPeso = (event) => {
    this.setState({ idTipoPeso: event.target.value });
  };

  handleInputPeso = (event) => {
    this.setState({ peso: event.target.value });
  };

  handleInputCodigoAnexoPartida = (event) => {
    this.setState({ codigoAnexoPartida: event.target.value });
  };

  handleInputDireccionPartida = (event) => {
    this.setState({ direccionPartida: event.target.value });
  };

  handleInputCodigoAnexoLlegada = (event) => {
    this.setState({ codigoAnexoLlegada: event.target.value });
  };

  handleInputDireccionLlegada = (event) => {
    this.setState({ direccionLlegada: event.target.value });
  };

  //------------------------------------------------------------------------------------------
  // Procesos impresión
  //------------------------------------------------------------------------------------------
  handleOpenImpresion = (idGuiaRemision) => {
    this.setState({ isOpenImpresion: true, idGuiaRemision: idGuiaRemision });
  };

  handlePrinterImpresion = async (size) => {
    const url = getPdfGuiaRemision(
      this.state.idGuiaRemision,
      size,
    );

    await pdfVisualizer.init({
      url: url,
      title: 'Guia de Remision',
      titlePageNumber: 'Página',
      titleLoading: 'Cargando...',
      onAfterClose: () => {
        this.clearView();
        this.handleCloseImpresion();
      },
    });
  };

  handleCloseImpresion = async () => {
    this.setState({ isOpenImpresion: false });
  };

  //------------------------------------------------------------------------------------------
  // Filtrar venta
  //------------------------------------------------------------------------------------------
  handleClearInputVenta = () => {
    this.setState({
      ventas: [],
      venta: null,
    });
  };

  handleFilterVenta = async (text) => {
    const searchWord = text;
    this.setState({ venta: null });

    if (isEmpty(searchWord)) {
      this.setState({ ventas: [] });
      return;
    }

    const { success, data, message } = await filterVenta(searchWord, this.state.idSucursal);

    if (!success) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: message,
      });
      return;
    }

    this.setState({
      ventas: data,
    });
  };

  handleSelectItemVenta = (value, filtrar = true) => {
    this.refVenta.current.initialize(
      `${value.comprobante.nombre} ${value.comprobante.serie}-${value.comprobante.numeracion}`,
    );

    this.setState({
      venta: value,
      ventas: [],
    }, () => {
      this.loadVenta({
        idVenta: value.idVenta,
        filtrar
      });
    });
  };

  //------------------------------------------------------------------------------------------
  // Filtrar traslado
  //------------------------------------------------------------------------------------------

  handleClearInputTraslado = () => {
    this.setState({
      traslados: [],
      traslado: null,
    });
  };

  handleFilterTraslado = async (text) => {
    const searchWord = text;
    this.setState({ venta: null });

    if (isEmpty(searchWord)) {
      this.setState({ traslados: [] });
      return;
    }

    const { success, data, message } = await filterTraslado(searchWord, this.state.idSucursal);

    if (!success) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: message,
      });
      return;
    }

    this.setState({
      traslados: data,
    });
  };

  handleSelectItemTraslado = (value, filtrar = true) => {
    this.refTraslado.current.initialize(
      `${value.comprobante.nombre} ${value.comprobante.serie}-${value.comprobante.numeracion}`,
    );

    this.setState({
      traslado: value,
      traslados: [],
    }, () => {
      this.loadTraslado({
        idTraslado: value.idTraslado,
        filtrar
      });
    });
  };

  //------------------------------------------------------------------------------------------
  // Filtrar personas
  //------------------------------------------------------------------------------------------

  handleClearInputPersona = () => {
    this.setState({
      personas: [],
      persona: null,
    });
  };

  handleFilterPersona = async (text) => {
    const searchWord = text;
    this.setState({ persona: null });

    if (isEmpty(searchWord)) {
      this.setState({ personas: [] });
      return;
    }

    const params = {
      opcion: 0,
      filter: searchWord,
    };

    const response = await filtrarPersona(params);

    if (response instanceof SuccessReponse) {
      this.setState({ personas: response.data });
    }

  };

  handleSelectItemPersona = (value) => {
    this.refPersona.current.initialize(
      value.documento + ' - ' + value.informacion,
    );
    this.setState({
      persona: value,
      personas: [],
    });
  };

  //------------------------------------------------------------------------------------------
  // Filtrar vehículo
  //------------------------------------------------------------------------------------------
  handleClearInputVehiculo = () => {
    this.setState({
      vehiculos: [],
      vehiculo: null,
    });
  };

  handleFilterVehiculo = async (text) => {
    const searchWord = text;
    this.setState({ vehiculo: null });

    if (isEmpty(searchWord)) {
      this.setState({ vehiculos: [] });
      return;
    }

    const params = {
      filter: searchWord,
    };

    const vehiculos = await this.fetchFiltrarVehiculo(params);

    this.setState({
      vehiculos: vehiculos,
    });
  };

  handleSelectItemVehiculo = (value) => {
    this.refVehiculo.current.initialize(`${value.marca}-${value.numeroPlaca}`);
    this.setState({
      vehiculo: value,
      vehiculos: [],
    });
  };

  //------------------------------------------------------------------------------------------
  // Filtrar conductor
  //------------------------------------------------------------------------------------------
  handleClearInputConductor = () => {
    this.setState({
      conductores: [],
      conductor: null,
    });
  };

  handleFilterConductor = async (text) => {
    const searchWord = text;
    this.setState({ conductor: null });

    if (isEmpty(searchWord)) {
      this.setState({ conductores: [] });
      return;
    }

    const params = {
      opcion: 1,
      filter: searchWord,
      conductor: true,
    };

    const conductores = await this.fetchFiltrarConductor(params);

    this.setState({
      conductores: conductores,
    });
  };

  handleSelectItemConductor = (value) => {
    this.refConductor.current.initialize(
      `${value.documento}, ${value.informacion}`,
    );
    this.setState({
      conductor: value,
      conductores: [],
    });
  };

  //------------------------------------------------------------------------------------------
  // Filtrar conductor publico
  //------------------------------------------------------------------------------------------
  handleClearInputConductorPublico = () => {
    this.setState({
      conductoresPublico: [],
      conductorPublico: null,
    });
  };

  handleFilterConductorPublico = async (text) => {
    const searchWord = text;
    this.setState({ conductorPublico: null });

    if (isEmpty(searchWord)) {
      this.setState({ conductores: [] });
      return;
    }

    const params = {
      opcion: 1,
      filter: searchWord,
      conductor: true,
    };

    const conductores = await this.fetchFiltrarConductor(params);

    this.setState({
      conductoresPublico: conductores,
    });
  };

  handleSelectItemConductorPublico = (value) => {
    this.refConductorPublico.current.initialize(
      `${value.documento}, ${value.informacion}`,
    );
    this.setState({
      conductorPublico: value,
      conductoresPublico: [],
    });
  };

  //------------------------------------------------------------------------------------------
  // Filtrar ubigeo partida
  //------------------------------------------------------------------------------------------
  handleClearInputaUbigeoPartido = () => {
    this.setState({
      ubigeosPartida: [],
      idUbigeoPartida: 0,
    });
  };

  handleFilterUbigeoPartido = async (text) => {
    const searchWord = text;
    this.setState({ idUbigeoPartida: 0 });

    if (isEmpty(searchWord)) {
      this.setState({ ubigeosPartida: [] });
      return;
    }

    const params = {
      filtrar: searchWord,
    };

    const ubigeos = await this.fetchFiltrarUbigeo(params);

    this.setState({
      ubigeosPartida: ubigeos,
    });
  };

  handleSelectItemUbigeoPartido = (value) => {
    this.refUbigeoPartida.current.initialize(
      value.departamento +
      ' - ' +
      value.provincia +
      ' - ' +
      value.distrito +
      ' (' +
      value.ubigeo +
      ')',
    );
    this.setState({
      ubigeosPartida: [],
      idUbigeoPartida: value.idUbigeo,
    });
  };

  //------------------------------------------------------------------------------------------
  // Filtrar ubigeo llegada
  //------------------------------------------------------------------------------------------
  handleClearInputaUbigeoLlegada = () => {
    this.setState({
      ubigeosLlegada: [],
      idUbigeoLlegada: 0,
    });
  };

  handleFilterUbigeoLlegada = async (text) => {
    const searchWord = text;
    this.setState({ idUbigeoLlegada: 0 });

    if (isEmpty(searchWord)) {
      this.setState({ ubigeosLlegada: [] });
      return;
    }

    const params = {
      filtrar: searchWord,
    };

    const ubigeos = await this.fetchFiltrarUbigeo(params);

    this.setState({
      ubigeosLlegada: ubigeos,
    });
  };

  handleSelectItemUbigeoLlegada = (value) => {
    this.refUbigeoLlegada.current.initialize(
      value.departamento +
      ' - ' +
      value.provincia +
      ' - ' +
      value.distrito +
      ' (' +
      value.ubigeo +
      ')',
    );
    this.setState({
      ubigeosLlegada: [],
      idUbigeoLlegada: value.idUbigeo,
    });
  };

  //------------------------------------------------------------------------------------------
  // Evento para guardar la guía de remisión
  //------------------------------------------------------------------------------------------
  handleSave = async () => {
    if (isEmpty(this.state.idMotivoTraslado)) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Seleccione el motivo de traslado.',
      }, () => {
        this.refMotivoTraslado.current.focus();
      });
      return;
    }

    if (
      this.state.idMotivoTraslado === MOTIVO_TRASLADO.VENTA
      &&
      !this.state.venta
    ) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Filtre una venta para continuar.',
      }, () => {
        this.refFiltrarVenta.current.focus();
      });
      return;
    }

    if (
      this.state.idMotivoTraslado === MOTIVO_TRASLADO.TRASLADO_ENTRE_ESTABLECIMIENTO_MISMA_EMPRESA
      &&
      !this.state.traslado
    ) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Filtre un traslado para continuar.',
      }, () => {
        this.refFiltrarTraslado.current.focus();
      });
      return;
    }

    if (!this.state.persona) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Seleccione una persona.',
      }, () => {
        this.refPersona.current.focus();
      });
      return;
    }

    if (isEmpty(this.state.idComprobante)) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Seleccione un comprobante.',
      }, () => {
        this.refComprobante.current.focus();
      });
      return;
    }

    if (isEmpty(this.state.idTipoPeso)) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Seleccione el tipo de peso.',
      }, () => {
        this.refTipoPeso.current.focus();
      });
      return;
    }

    if (isEmpty(this.state.peso)) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Ingrese el peso total.',
      }, () => {
        this.refPeso.current.focus();
      });
      return;
    }

    if (
      this.state.idModalidadTraslado === MODALIDAD_TRASLADO.TRANSPORTE_PUBLICO &&
      isEmpty(this.state.conductorPublico)
    ) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Seleccione el conductor que va transportar.',
      }, () => {
        this.refFiltrarConductorPublico.current.focus();
      });
      return;
    }

    if (
      this.state.idModalidadTraslado === MODALIDAD_TRASLADO.TRANSPORTE_PRIVADO &&
      isEmpty(this.state.vehiculo)
    ) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Seleccione el vehículo que va transportar.',
      }, () => {
        this.refFiltrarVehiculo.current.focus();
      });
      return;
    }

    if (
      this.state.idModalidadTraslado === MODALIDAD_TRASLADO.TRANSPORTE_PRIVADO &&
      isEmpty(this.state.conductor)
    ) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Seleccione el conductor que va transportar.',
      }, () => {
        this.refFiltrarConductor.current.focus();
      });
      return;
    }

    if (
      this.state.idMotivoTraslado === MOTIVO_TRASLADO.TRASLADO_ENTRE_ESTABLECIMIENTO_MISMA_EMPRESA &&
      isEmpty(this.state.codigoAnexoPartida)
    ) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Ingrese el código de anexo de partida.',
      }, () => {
        this.refCodigoAnexoPartida.current.focus();
      });
      return;
    }

    if (isEmpty(this.state.direccionPartida)) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Ingrese la dirección de partida.',
      }, () => {
        this.refDireccionPartida.current.focus();
      });
      return;
    }

    if (
      !isNumeric(this.state.idUbigeoPartida) ||
      this.state.idUbigeoPartida <= 0
    ) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Selecciona el ubigeo de partida.',
      }, () => {
        this.refFiltrarUbigeoPartida.current.focus();
      });
      return;
    }

    if (
      this.state.idMotivoTraslado === MOTIVO_TRASLADO.TRASLADO_ENTRE_ESTABLECIMIENTO_MISMA_EMPRESA &&
      isEmpty(this.state.codigoAnexoLlegada)
    ) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Ingrese el código de anexo de llegada.',
      }, () => {
        this.refCodigoAnexoLlegada.current.focus();
      });
    }

    if (isEmpty(this.state.direccionLlegada)) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Ingrese la dirección de llegada.',
      }, () => {
        this.refDireccionLlegada.current.focus();
      });
      return;
    }

    if (
      !isNumeric(this.state.idUbigeoLlegada) ||
      this.state.idUbigeoLlegada <= 0
    ) {
      alertKit.warning({
        title: 'Guía de Remisión',
        message: 'Selecciona el ubigeo de llegada.',
      }, () => {
        this.refFiltrarUbigeoLlegada.current.focus();
      });
      return;
    }

    const accept = await alertKit.question({
      title: 'Guía de Remisión',
      message: '¿Está seguro de continuar?',
    });

    if (accept) {
      const data = {
        idVenta: this.state.venta?.idVenta || null,
        idTraslado: this.state.traslado?.idTraslado || null,

        idPersona: this.state.persona.idPersona,

        idSucursal: this.state.idSucursal,
        idComprobante: this.state.idComprobante,
        idModalidadTraslado: this.state.idModalidadTraslado,
        idMotivoTraslado: this.state.idMotivoTraslado,
        fechaTraslado: this.state.fechaTraslado,
        idTipoPeso: this.state.idTipoPeso,
        peso: this.state.peso,
        idVehiculo:
          this.state.idModalidadTraslado === MODALIDAD_TRASLADO.TRANSPORTE_PRIVADO ?
            this.state.vehiculo.idVehiculo : null,
        idConductor:
          this.state.idModalidadTraslado === MODALIDAD_TRASLADO.TRANSPORTE_PUBLICO
            ? this.state.conductorPublico.idPersona
            : this.state.conductor.idPersona,

        codigoAnexoPartida: this.state.codigoAnexoPartida,
        direccionPartida: this.state.direccionPartida,
        idUbigeoPartida: this.state.idUbigeoPartida,

        codigoAnexoLlegada: this.state.codigoAnexoLlegada,
        direccionLlegada: this.state.direccionLlegada,
        idUbigeoLlegada: this.state.idUbigeoLlegada,

        detalles: this.state.detalles,
        estado: 1,
        idUsuario: this.state.idUsuario,
      };

      alertKit.loading({
        message: 'Procesando información...',
      });
      const response = await createGuiaRemision(data);

      if (response instanceof SuccessReponse) {
        alertKit.close();
        this.handleOpenImpresion(response.data.idGuiaRemision);
      }

      if (response instanceof ErrorResponse) {
        if (response.getType() === CANCELED) return;

        alertKit.warning({
          title: 'Guía de Remisión',
          message: response.getMessage(),
        });
      }
    }
  };

  //------------------------------------------------------------------------------------------
  // Evento para limpiar la guía de remisión
  //------------------------------------------------------------------------------------------
  handleClear = async () => {
    const accept = await alertKit.question({
      title: 'Guía de Remisión',
      message: '¿Está seguro de limpiar todo el contenido?',
    });

    if (accept) {
      this.clearView();
    }
  };

  //------------------------------------------------------------------------------------------
  // Evento para cerrar la guía de remisión
  //------------------------------------------------------------------------------------------
  handleGoBack = () => {
    this.props.history.goBack();
  }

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

  render() {
    return (
      <ContainerWrapper>
        <SpinnerView
          loading={this.state.loading}
          message={this.state.msgLoading}
        />

        <ModalImpresion
          isOpen={this.state.isOpenImpresion}
          clear={this.clearView}

          handleClose={this.handleCloseImpresion}
          handlePrinterA4={this.handlePrinterImpresion.bind(this, 'A4')}
          handlePrinter80MM={this.handlePrinterImpresion.bind(this, '80mm')}
          handlePrinter58MM={this.handlePrinterImpresion.bind(this, '58mm')}
        />

        <Title
          title="Guía Remisión"
          subTitle="CREAR"
          icon={<i className="fa fa-plus"></i>}
          handleGoBack={this.handleGoBack}
        />

        <div className="mb-3">
          <div className="flex flex-wrap gap-3">
            <Button className="btn-success w-full md:w-auto" onClick={this.handleSave}>
              <i className="fa fa-save"></i> Guardar
            </Button>
            <Button
              className="btn-outline-info w-full md:w-auto"
              onClick={() => this.handleClear()}
            >
              <i className="fa fa-trash"></i> Limpiar
            </Button>
            <Button
              className="btn-outline-danger w-full md:w-auto"
              onClick={this.handleGoBack}
            >
              <i className="fa fa-close"></i> Cancelar
            </Button>
          </div>
        </div>

        <Form
          refMotivoTraslado={this.refMotivoTraslado}
          idMotivoTraslado={this.state.idMotivoTraslado}
          motivoTraslado={this.state.motivoTraslado}
          handleSelectMotivoTraslado={this.handleSelectMotivoTraslado}

          refFiltrarVenta={this.refFiltrarVenta}
          refVenta={this.refVenta}
          ventas={this.state.ventas}
          handleClearInputVenta={this.handleClearInputVenta}
          handleFilterVenta={this.handleFilterVenta}
          handleSelectItemVenta={this.handleSelectItemVenta}

          refFiltrarTraslado={this.refFiltrarTraslado}
          refTraslado={this.refTraslado}
          traslados={this.state.traslados}
          handleClearInputTraslado={this.handleClearInputTraslado}
          handleFilterTraslado={this.handleFilterTraslado}
          handleSelectItemTraslado={this.handleSelectItemTraslado}

          refComprobante={this.refComprobante}
          comprobantes={this.state.comprobantes}
          idComprobante={this.state.idComprobante}
          handleSelectComprobante={this.handleSelectComprobante}

          venta={this.state.venta}

          refFiltrarPersona={this.refFiltrarPersona}
          refPersona={this.refPersona}
          personas={this.state.personas}
          handleClearInputPersona={this.handleClearInputPersona}
          handleFilterPersona={this.handleFilterPersona}
          handleSelectItemPersona={this.handleSelectItemPersona}

          idModalidadTraslado={this.state.idModalidadTraslado}
          handleInputModalidadTraslado={this.handleInputModalidadTraslado}

          fechaTraslado={this.state.fechaTraslado}
          handleInputFechaTraslado={this.handleInputFechaTraslado}

          refTipoPeso={this.refTipoPeso}
          idTipoPeso={this.state.idTipoPeso}
          tipoPeso={this.state.tipoPeso}
          handleSelectTipoPeso={this.handleSelectTipoPeso}

          refPeso={this.refPeso}
          peso={this.state.peso}
          handleInputPeso={this.handleInputPeso}

          refVehiculo={this.refVehiculo}
          disabledPublica={this.state.disabledPublica}
          refFiltrarVehiculo={this.refFiltrarVehiculo}
          vehiculos={this.state.vehiculos}
          handleClearInputVehiculo={this.handleClearInputVehiculo}
          handleFilterVehiculo={this.handleFilterVehiculo}
          handleSelectItemVehiculo={this.handleSelectItemVehiculo}

          refConductor={this.refConductor}
          refFiltrarConductor={this.refFiltrarConductor}
          conductores={this.state.conductores}
          handleClearInputConductor={this.handleClearInputConductor}
          handleFilterConductor={this.handleFilterConductor}
          handleSelectItemConductor={this.handleSelectItemConductor}

          refConductorPublico={this.refConductorPublico}
          disabledPrivado={this.state.disabledPrivado}
          refFiltrarConductorPublico={this.refFiltrarConductorPublico}
          conductoresPublico={this.state.conductoresPublico}
          handleClearInputConductorPublico={this.handleClearInputConductorPublico}
          handleFilterConductorPublico={this.handleFilterConductorPublico}
          handleSelectItemConductorPublico={this.handleSelectItemConductorPublico}

          refCodigoAnexoPartida={this.refCodigoAnexoPartida}
          codigoAnexoPartida={this.state.codigoAnexoPartida}
          handleInputCodigoAnexoPartida={this.handleInputCodigoAnexoPartida}

          refDireccionPartida={this.refDireccionPartida}
          direccionPartida={this.state.direccionPartida}
          handleInputDireccionPartida={this.handleInputDireccionPartida}

          refUbigeoPartida={this.refUbigeoPartida}
          refFiltrarUbigeoPartida={this.refFiltrarUbigeoPartida}
          ubigeosPartida={this.state.ubigeosPartida}
          handleClearInputaUbigeoPartido={this.handleClearInputaUbigeoPartido}
          handleFilterUbigeoPartido={this.handleFilterUbigeoPartido}
          handleSelectItemUbigeoPartido={this.handleSelectItemUbigeoPartido}

          refCodigoAnexoLlegada={this.refCodigoAnexoLlegada}
          codigoAnexoLlegada={this.state.codigoAnexoLlegada}
          handleInputCodigoAnexoLlegada={this.handleInputCodigoAnexoLlegada}

          refDireccionLlegada={this.refDireccionLlegada}
          direccionLlegada={this.state.direccionLlegada}
          handleInputDireccionLlegada={this.handleInputDireccionLlegada}

          refUbigeoLlegada={this.refUbigeoLlegada}
          refFiltrarUbigeoLlegada={this.refFiltrarUbigeoLlegada}
          ubigeosLlegada={this.state.ubigeosLlegada}
          handleClearInputaUbigeoLlegada={this.handleClearInputaUbigeoLlegada}
          handleFilterUbigeoLlegada={this.handleFilterUbigeoLlegada}
          handleSelectItemUbigeoLlegada={this.handleSelectItemUbigeoLlegada}

          detalles={this.state.detalles}
        />
      </ContainerWrapper>
    );
  }
}

GuiaRemisionCrear.propTypes = {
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
};

/**
 *
 * Método encargado de traer la información de redux
 */
const mapStateToProps = (state) => {
  return {
    token: state.principal,
  };
};

/**
 *
 * Método encargado de conectar con redux y exportar la clase
 */
const ConnectedGuiaRemisionCrear = connect(
  mapStateToProps,
  null,
)(GuiaRemisionCrear);

export default ConnectedGuiaRemisionCrear;
