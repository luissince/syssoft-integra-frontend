import React from 'react';
import {
  formatTime,
  limitarCadena,
  isEmpty,
  formatNumberWithZeros,
  isText,
  guId,
  getPathNavigation,
} from '../../../../helper/utils.helper';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import Paginacion from '../../../../components/Paginacion';
import ContainerWrapper from '@/components/Container';
import { images } from '../../../../helper';
import SuccessReponse from '../../../../model/class/response';
import ErrorResponse from '../../../../model/class/error-response';
import {
  anularBoletaCpeSunat,
  anularFacturaCpeSunat,
  comboComprobante,
  comboSucursal,
  getPdfGuiaRemision,
  facturarCpeSunat,
  guiaRemisionCpeSunat,
  listCpeSunat,
  getXmlSunat,
} from '../../../../network/rest/principal.network';
import { CANCELED } from '../../../../model/types/types';
import CustomComponent from '@/components/CustomComponent';
import {
  VENTA,
  GUIA_DE_REMISION,
  NOTA_DE_CREDITO,
} from '../../../../model/types/tipo-comprobante';
import { SpinnerView } from '../../../../components/Spinner';
import Title from '../../../../components/Title';
import Button from '../../../../components/Button';
import Search from '../../../../components/Search';
import {
  setListaCpeSunatData,
  setListaCpeSunatPaginacion,
} from '../../../../redux/predeterminadoSlice';
import pdfVisualizer from 'pdf-visualizer';
import { downloadFileAsync } from '@/redux/downloadSlice';
import { Link } from 'react-router-dom';
import DropdownActions from '../../../../components/DropdownActions';
import { alertKit } from 'alert-kit';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { DatePicker } from '@/components/DatePicker';
import { emailAsync } from '@/redux/emailSlice';
import { documentsPdfVentaUrl } from '@/network/rest/api-client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

/**
 * Componente que representa una funcionalidad específica.
 * @extends CustomComponent
 */
class CpeElectronicos extends CustomComponent {
  /**
   *
   * Constructor
   */
  constructor(props) {
    super(props);
    this.state = {
      initialLoad: true,
      initialMessage: 'Cargando datos...',

      loading: false,
      lista: [],
      restart: false,

      // viewPdf: statePrivilegio(
      //   this.props.token.userToken.menus[7].submenu[0].privilegio[0].estado,
      // ),
      // viewXml: statePrivilegio(
      //   this.props.token.userToken.menus[7].submenu[0].privilegio[1].estado,
      // ),
      // viewEmail: statePrivilegio(
      //   this.props.token.userToken.menus[7].submenu[0].privilegio[2].estado,
      // ),
      // ViewResumenDiario: statePrivilegio(
      //   this.props.token.userToken.menus[7].submenu[0].privilegio[3].estado,
      // ),
      // viewDeclarar: statePrivilegio(
      //   this.props.token.userToken.menus[7].submenu[0].privilegio[4].estado,
      // ),

      fechaInicio: new Date().toISOString(),
      fechaFinal: new Date().toISOString(),
      idComprobante: '',
      estado: '0',

      comprobantes: [],
      sucursales: [],

      buscar: '',

      opcion: 0,
      paginacion: 0,
      totalPaginacion: 0,
      filasPorPagina: 10,
      messageTable: 'Cargando información...',

      view: 'tabla',

      idSucursal: this.props.token.project.idSucursal,
      idUsuario: this.props.token.userToken.idUsuario,
    };

    this.refPaginacion = React.createRef();

    this.refSearch = React.createRef();

    this.abortControllerTable = new AbortController();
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
    const comprobante = new URLSearchParams(url).get('comprobante');
    if (isText(comprobante)) {
      this.setState({ buscar: comprobante });
    }

    await this.loadData();
  }

  componentWillUnmount() {
    this.abortControllerTable.abort();
  }

  /*
  |--------------------------------------------------------------------------
  | Métodos de acción
  |--------------------------------------------------------------------------
  |
  | Carga los datos iniciales necesarios para inicializar el componente. Este método se utiliza típicamente
  | para obtener datos desde un servicio externo, como una API o una base de datos, y actualizar el estado del
  | componente en consecuencia. El método loadData puede ser responsable de realizar peticiones asíncronas
  | para obtener los datos iniciales y luego actualizar el estado del componente una vez que los datos han sido
  | recuperados. La función loadData puede ser invocada en el montaje inicial del componente para asegurarse
  | de que los datos requeridos estén disponibles antes de renderizar el componente en la interfaz de usuario.
  |
  */

  loadData = async () => {
    const cpeSunatLista = this.props.cpeSunatLista;

    if (
      cpeSunatLista &&
      cpeSunatLista.data &&
      cpeSunatLista.paginacion
    ) {
      this.setState(cpeSunatLista.data);
      this.refPaginacion.current.upperPageBound = cpeSunatLista.paginacion.upperPageBound;
      this.refPaginacion.current.lowerPageBound = cpeSunatLista.paginacion.lowerPageBound;
      this.refPaginacion.current.isPrevBtnActive = cpeSunatLista.paginacion.isPrevBtnActive;
      this.refPaginacion.current.isNextBtnActive = cpeSunatLista.paginacion.isNextBtnActive;
      this.refPaginacion.current.pageBound = cpeSunatLista.paginacion.pageBound;
      this.refPaginacion.current.messagePaginacion = cpeSunatLista.paginacion.messagePaginacion;

      this.refSearch.current.initialize(cpeSunatLista.data.buscar);
    } else {
      const [facturado, notaCredito, guiaRemision, sucursales] =
        await Promise.all([
          this.fetchComprobante(VENTA),
          this.fetchComprobante(NOTA_DE_CREDITO),
          this.fetchComprobante(GUIA_DE_REMISION),
          this.fetchSucursal(),
        ]);

      const comprobantes = [...facturado, ...notaCredito, ...guiaRemision];

      const sucursal = sucursales.find(
        (item) => item.idSucursal === this.props.token.project.idSucursal,
      );

      this.setState({
        idSucursal: sucursal.idSucursal,
        comprobantes: comprobantes,
        sucursales: sucursales,
        initialLoad: false,
      }, async () => {
        this.loadInit();
        this.updateReduxState();
      });
    }
  };

  updateReduxState() {
    this.props.setListaCpeSunatData(this.state);
    this.props.setListaCpeSunatPaginacion({
      upperPageBound: this.refPaginacion.current.upperPageBound,
      lowerPageBound: this.refPaginacion.current.lowerPageBound,
      isPrevBtnActive: this.refPaginacion.current.isPrevBtnActive,
      isNextBtnActive: this.refPaginacion.current.isNextBtnActive,
      pageBound: this.refPaginacion.current.pageBound,
      messagePaginacion: this.refPaginacion.current.messagePaginacion,
    });
  }

  async fetchComprobante(tipo) {
    const params = {
      tipo: tipo,
      idSucursal: this.state.idSucursal,
    };

    const response = await comboComprobante(
      params,
      this.abortControllerTable.signal,
    );

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  async fetchSucursal() {
    const response = await comboSucursal(this.abortControllerTable.signal);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return [];
    }
  }

  loadInit = async () => {
    if (this.state.loading) return;

    await this.setStateAsync({ paginacion: 1, restart: true });
    this.fillTable(0);
    await this.setStateAsync({ opcion: 0 });
  };

  searchText = async (text) => {
    if (this.state.loading) return;

    if (text.trim().length === 0) return;

    await this.setStateAsync({ paginacion: 1, restart: false, buscar: text });
    this.fillTable(1);
    await this.setStateAsync({ opcion: 1 });
  };

  async searchOpciones() {
    if (this.state.loading) return;

    if (this.state.fechaInicio > this.state.fechaFinal) return;

    await this.setStateAsync({ paginacion: 1, restart: true });
    this.fillTable(2);
    await this.setStateAsync({ opcion: 2 });
  }

  paginacionContext = async (listid) => {
    await this.setStateAsync({ paginacion: listid, restart: false });
    this.onEventPaginacion();
  };

  onEventPaginacion = () => {
    this.fillTable(this.state.opcion);
  };

  fillTable = async (opcion) => {
    this.setState({
      loading: true,
      lista: [],
      messageTable: 'Cargando información...',
    });

    const params = {
      opcion: opcion,
      buscar: this.state.buscar,
      fechaInicio: format(this.state.fechaInicio, "yyyy-MM-dd"),
      fechaFinal: format(this.state.fechaFinal, "yyyy-MM-dd"),
      idComprobante: this.state.idComprobante,
      estado: this.state.estado,
      idSucursal: this.state.idSucursal,
      posicionPagina: (this.state.paginacion - 1) * this.state.filasPorPagina,
      filasPorPagina: this.state.filasPorPagina,
    };

    const response = await listCpeSunat(
      params,
      this.abortControllerTable.signal,
    );

    if (response instanceof SuccessReponse) {
      const totalPaginacion = parseInt(
        String(Math.ceil(Number(response.data.total) / this.state.filasPorPagina)),
      );

      this.setState({
        loading: false,
        lista: response.data.result,
        totalPaginacion: totalPaginacion,
      }, () => {
        this.updateReduxState();
      });
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      this.setState({
        loading: false,
        lista: [],
        totalPaginacion: 0,
        messageTable: response.getMessage(),
      });
    }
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

  handleChangeView = (value) => {
    this.setState({ view: value }, () => this.updateReduxState());
  };

  handleInputFechaInicio = (selectedDate) => {
    this.setState({ fechaInicio: selectedDate }, () => {
      this.searchOpciones();
    });
  };

  handleInputFechaFinal = (selectedDate) => {
    this.setState({ fechaFinal: selectedDate }, () => {
      this.searchOpciones();
    });
  };

  handleSelectComprobante = (value) => {
    this.setState({ idComprobante: value }, () => {
      this.searchOpciones();
    });
  };

  handleSelectEstado = (value) => {
    this.setState({ estado: value }, () => {
      this.searchOpciones();
    });
  };

  handleSelectSucursal = (event) => {
    this.setState({ idSucursal: event.target.value }, async () => {
      const facturado = await this.fetchComprobante(VENTA);
      const notaCredito = await this.fetchComprobante(NOTA_DE_CREDITO);
      const guiaRemision = await this.fetchComprobante(GUIA_DE_REMISION);

      const comprobantes = [...facturado, ...notaCredito, ...guiaRemision];

      this.setState({ idComprobante: '', comprobantes });
      this.loadInit();
    });
  };

  handleSendFacturar = async (idVenta) => {
    const accept = await alertKit.question({
      title: 'Cpe Sunat',
      message: '¿Está seguro de enviar el comprobante electrónico?',
      acceptButton: {
        html: "<i class='fa fa-check'></i> Aceptar",
      },
      cancelButton: {
        html: "<i class='fa fa-close'></i> Cancelar",
      },
    });

    if (accept) {
      alertKit.loading({
        message: 'Procesando información...',
      });

      const response = await facturarCpeSunat(idVenta);

      if (response instanceof SuccessReponse) {
        const { state, accept, code, description } = response.data;

        if (state) {
          if (accept) {
            alertKit.success({
              title: 'Cpe Sunat',
              message: 'Código ' + code + ' ' + description
            }, () => {
              this.onEventPaginacion();
            });
          } else {
            alertKit.warning({
              title: 'Cpe Sunat',
              message: 'Código ' + code + ' ' + description,
            });
          }
        } else {
          alertKit.warning({
            title: 'Cpe Sunat',
            message: 'Código ' + code + ' ' + description,
          });
        }
      }

      if (response instanceof ErrorResponse) {
        if (response.getType() === CANCELED) return;

        alertKit.warning({
          title: 'Cpe Sunat',
          message: response.getMessage()
        });
      }
    }
  };

  handleSendResumenDiario = async (idVenta, comprobante) => {
    const accept = await alertKit.question({
      title: 'Cpe Sunat',
      message: `¿Está seguro de anular el comprobante electrónico ${comprobante}, se va hacer un resumen diario?`,
      acceptButton: {
        html: "<i class='fa fa-check'></i> Aceptar",
      },
      cancelButton: {
        html: "<i class='fa fa-close'></i> Cancelar",
      },
    });

    if (accept) {
      alertKit.loading({
        message: 'Procesando información...',
      });

      const response = await anularBoletaCpeSunat(idVenta);

      if (response instanceof SuccessReponse) {
        const { state, accept, code, description } = response.data;

        if (state) {
          if (accept) {
            alertKit.success({
              title: 'Cpe Sunat',
              message: 'Código ' + code + ' ' + description,
            }, () => {
              this.onEventPaginacion();
            },
            );
          } else {
            alertKit.warning({
              title: 'Cpe Sunat',
              message: 'Código ' + code + ' ' + description,
            });
          }
        } else {
          alertKit.warning({
            title: 'Cpe Sunat',
            message: 'Código ' + code + ' ' + description,
          });
        }
      }

      if (response instanceof ErrorResponse) {
        if (response.getType() === CANCELED) return;

        alertKit.warning({
          title: 'Cpe Sunat',
          message: response.getMessage()
        });
      }
    }
  };

  handleSendComunicacionDeBaja = async (idVenta, comprobante) => {
    const accept = await alertKit.question({
      title: 'Cpe Sunat',
      message: `¿Está seguro de anular el comprobante electrónico ${comprobante}, se va hacer una comunicación de baja?`,
      acceptButton: {
        html: "<i class='fa fa-check'></i> Aceptar",
      },
      cancelButton: {
        html: "<i class='fa fa-close'></i> Cancelar",
      },
    });

    if (accept) {
      alertKit.loading({
        message: 'Procesando información...',
      });

      const response = await anularFacturaCpeSunat(idVenta);

      if (response instanceof SuccessReponse) {
        const { state, accept, code, description } = response.data;

        if (state) {
          if (accept) {
            alertKit.success({
              title: 'Cpe Sunat',
              message: 'Código ' + code + ' ' + description,
            }, () => {
              this.onEventPaginacion();
            },
            );
          } else {
            alertKit.warning({
              title: 'Cpe Sunat',
              message: 'Código ' + code + ' ' + description,
            });
          }
        } else {
          alertKit.warning({
            title: 'Cpe Sunat',
            message: 'Código ' + code + ' ' + description,
          });
        }
      }

      if (response instanceof ErrorResponse) {
        if (response.getType() === CANCELED) return;

        alertKit.error({
          title: 'Cpe Sunat',
          message: response.getMessage()
        });
      }
    }
  };

  handleSendGuiaRemision = async (idGuiaRemision) => {
    const accept = await alertKit.question({
      title: 'Cpe Sunat',
      message: '¿Está seguro de enviar el comprobante electrónico?',
      acceptButton: {
        html: "<i class='fa fa-check'></i> Aceptar",
      },
      cancelButton: {
        html: "<i class='fa fa-close'></i> Cancelar",
      },
    });

    if (accept) {
      alertKit.loading({
        message: 'Procesando información...',
      });

      const response = await guiaRemisionCpeSunat(idGuiaRemision);

      if (response instanceof SuccessReponse) {
        const { state, accept, code, description } = response.data;

        if (state) {
          if (accept) {
            alertKit.success({
              title: 'Cpe Sunat',
              message: 'Código ' + code + ' ' + description,
            }, () => {
              this.onEventPaginacion();
            },
            );
          } else {
            alertKit.warning({
              title: 'Cpe Sunat',
              message: 'Código ' + code + ' ' + description,
            });
          }
        } else {
          alertKit.warning({
            title: 'Cpe Sunat',
            message: 'Código ' + code + ' ' + description,
          });
        }
      }

      if (response instanceof ErrorResponse) {
        if (response.getType() === CANCELED) return;

        alertKit.error({
          title: 'Cpe Sunat',
          message: response.getMessage()
        });
      }
    }
  };

  handleOpenPrinter = async (idComprobante, tipo, size) => {
    let url = '';

    if (tipo === 'fac') {
      url = documentsPdfVentaUrl({
        idVenta: idComprobante,
        size,
      });

    } else {
      url = getPdfGuiaRemision(idComprobante, size);
    }

    await pdfVisualizer.init({
      url,
      title: 'CPE Sunat',
      titlePageNumber: 'Página',
      titleLoading: 'Cargando...',
    });
  };

  handleDownloadXml = (idComprobante) => {
    const url = getXmlSunat(idComprobante);
    this.props.downloadFileAsync({
      payload: {
        method: 'GET',
        url,
      },
    });
  };

  handleSendEmail = async (comprobante) => {
    const { documento } = this.props.empresa;

    if (isEmpty(comprobante.email)) {
      alertKit.warning({
        title: "Cpe Sunat",
        message: "El email del cliente esta vació, debes agregar en contactos."
      });
      return;
    }

    const html = `
    <div style="margin:0;padding:24px 12px;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#334155;">
      <div style="max-width:600px;margin:0 auto;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">

        <div style="padding:25px 30px;background-color:#1e293b;color:#ffffff;">
          <h2 style="margin:0;font-size:21px;font-weight:600;">
            Comprobante Electrónico
          </h2>
          <p style="margin:8px 0 0;font-size:12px;color:#cbd5e1;">
            DOCUMENTO ELECTRÓNICO
          </p>
        </div>

        <div style="padding:30px;">
          <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">
            Estimado cliente <strong>${comprobante.informacion}</strong>,
          </p>

          <p style="margin:0 0 25px;font-size:14px;line-height:1.7;color:#64748b;">
            Le hacemos llegar la información de su comprobante electrónico.
            A continuación, encontrará los datos correspondientes:
          </p>

          <div style="padding:22px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">

            <p style="margin:0 0 8px;font-size:11px;font-weight:bold;color:#64748b;letter-spacing:1px;">
              DETALLE DEL COMPROBANTE
            </p>

            <h2 style="margin:0 0 20px;font-size:24px;color:#0f172a;">
              ${comprobante.serie} - ${comprobante.numeracion}
            </h2>

            <div style="border-top:1px solid #e2e8f0;padding-top:18px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="50%" valign="top" style="padding:0 10px 18px 0;">
                    <p style="margin:0 0 5px;font-size:11px;color:#64748b;">RUC DEL EMISOR</p>
                    <p style="margin:0;font-size:14px;font-weight:bold;color:#334155;">${documento}</p>
                  </td>
                  <td width="50%" valign="top" style="padding:0 0 18px 10px;">
                    <p style="margin:0 0 5px;font-size:11px;color:#64748b;">TIPO DE COMPROBANTE</p>
                    <p style="margin:0;font-size:14px;font-weight:bold;color:#334155;">${comprobante.comprobante}</p>
                  </td>
                </tr>
                <tr>
                  <td width="50%" valign="top" style="padding:0 10px 0 0;">
                    <p style="margin:0 0 5px;font-size:11px;color:#64748b;">RUC / DNI DEL CLIENTE</p>
                    <p style="margin:0;font-size:14px;font-weight:bold;color:#334155;">${comprobante.documento}</p>
                  </td>
                  <td width="50%" valign="top" style="padding:0 0 0 10px;">
                    <p style="margin:0 0 5px;font-size:11px;color:#64748b;">FECHA DE EMISIÓN</p>
                    <p style="margin:0;font-size:14px;font-weight:bold;color:#334155;">${comprobante.fecha}</p>
                  </td>
                </tr>
              </table>
            </div>

          </div>

          <p style="margin:25px 0;font-size:14px;line-height:1.7;color:#64748b;">
            Los archivos PDF y XML del comprobante se encuentran adjuntos a este correo.
          </p>

          <p style="margin:0;font-size:14px;line-height:1.7;">
            Saludos cordiales,<br/>
            <strong>Equipo de Administración</strong>
          </p>
        </div>

        <div style="padding:18px 30px;background-color:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;">
          <p style="margin:0;font-size:11px;color:#94a3b8;">
            Correo electrónico automático · Comprobante Electrónico
          </p>
        </div>

      </div>
    </div>
    `;

    const payload = {
      to: {
        address: comprobante.email,
        name: comprobante.informacion
      },
      subject: "Comprobante Electrónico",
      html: html,
      attachments: [
        {
          filename: comprobante.tipo === 'fac'
            ? `VENTA ${comprobante.serie}-${comprobante.numeracion} - ${comprobante.informacion}.pdf`
            : `GUIA DE REMISIÓN ${comprobante.serie}-${comprobante.numeracion} - ${comprobante.informacion}.pdf`,
          href: comprobante.tipo === 'fac'
            ? documentsPdfVentaUrl({
              idVenta: comprobante.idComprobante,
              size: 'A4'
            })
            : getPdfGuiaRemision(comprobante.idComprobante, 'A4'),
          contentType: 'application/pdf',
        },
        {
          filename: comprobante.tipo === 'fac'
            ? `VENTA ${comprobante.serie}-${comprobante.numeracion} - ${comprobante.informacion}.xml`
            : `GUIA DE REMISIÓN ${comprobante.serie}-${comprobante.numeracion} - ${comprobante.informacion}.xml`,
          href: getXmlSunat(comprobante.idComprobante),
          contentType: 'application/xml',
        },
      ],
    }

    const id = guId();

    this.props.emailAsync({
      id,
      to: payload.to.address,
      payload,
    });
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

  opcionButtonEnvio(image, alt, onClick) {
    return (
      <Button className="btn-light btn-sm" onClick={onClick}>
        <img src={image} alt={alt} width="22" />
      </Button>
    );
  }

  renderEstado(item) {
    if (item.tipo === 'fac') {
      if (item.estado === 0) {
        return this.opcionButtonEnvio(images.unable, 'Error', () => {
          this.handleSendFacturar(item.idComprobante);
        });
      }

      if (isEmpty(item.xmlSunat)) {
        return this.opcionButtonEnvio(images.reuse, 'Reutilizar', () => {
          this.handleSendFacturar(item.idComprobante);
        });
      }

      if (item.xmlSunat === '0') {
        return this.opcionButtonEnvio(images.accept, 'Aceptar');
      }

      if (item.xmlSunat === '2987' || item.xmlSunat === '1032') {
        return this.opcionButtonEnvio(images.error, 'Anulado');
      }

      return this.opcionButtonEnvio(images.unable, 'Incapaz', () => {
        this.handleSendFacturar(item.idComprobante);
      });
    } else {
      if (item.estado === 0) {
        return this.opcionButtonEnvio(images.unable, 'Error', () => {
          this.handleSendGuiaRemision(item.idComprobante);
        });
      }

      if (isEmpty(item.xmlSunat)) {
        return this.opcionButtonEnvio(images.reuse, 'Reutilizar', () => {
          this.handleSendGuiaRemision(item.idComprobante);
        });
      }

      if (item.xmlSunat === '2987' || item.xmlSunat === '1032') {
        return this.opcionButtonEnvio(images.error, 'Anulado');
      }

      if (item.xmlSunat === '0') {
        return this.opcionButtonEnvio(images.accept, 'Aceptar');
      }

      return this.opcionButtonEnvio(images.unable, 'Incapaz', () => {
        this.handleSendGuiaRemision(item.idComprobante);
      });
    }
  }

  renderTable = () => {
    const { loading, lista, view } = this.state;

    if (loading) {
      return (
        <div className="flex flex-col items-center py-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-3"></div>
          <p className="text-gray-500">Cargando información...</p>
        </div>
      );
    }

    if (isEmpty(lista)) {
      return (
        <div className={cn(
          "text-center py-6",
          view === "tabla" ? "" : "rounded border",
        )}>
          <div className="text-gray-500">
            <i className="bi bi-box text-4xl mb-3 block"></i>
            <p className="text-lg font-medium">No se encontraron ventas</p>
            <p className="text-sm">Intenta cambiar los filtros</p>
          </div>
        </div>
      );
    }

    return (
      <div className={cn(
        view === "tabla"
          ? "divide-y divide-gray-200"
          : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 auto-rows-fr"
      )}>
        {
          lista.map((item, index) => {
            const descripcion =
              item.xmlDescripcion === ''
                ? 'Por Generar Xml'
                : limitarCadena(item.xmlDescripcion, 90, '...');

            const estadoSunatLabel = item.estado !== 3 ? 'DECLARAR' : 'DAR DE BAJA';
            const estadoSunatClass = item.estado !== 3 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';

            return (
              <div
                key={index}
                className={cn(
                  "text-sm text-gray-900",
                  view === "tabla"
                    ? "grid grid-cols-[0.5fr_1.0fr_1.0fr_1.5fr_1.5fr_1.0fr_1.0fr_1.5fr] py-3 gap-x-3 items-center"
                    : "flex flex-col h-full gap-3 rounded border p-3"
                )}
              >
                <div className={view === "tabla" ? "contents" : "flex-1 flex flex-col gap-3"}>
                  {
                    view === "tabla" && (
                      <div className=" text-center hidden md:block">
                        {item.id}
                      </div>
                    )
                  }

                  <div className={cn(
                    view === "tabla" ? "text-center" : "",
                  )}>
                    <DropdownActions
                      options={[
                        {
                          image: images.pdf,
                          tooltip: 'PDF A4',
                          label: 'PDF A4',
                          onClick: () => this.handleOpenPrinter(item.idComprobante, item.tipo, 'A4'),
                        },
                        {
                          image: images.invoice,
                          tooltip: 'PDF Ticket 80mm',
                          label: 'PDF Ticket 80mm',
                          onClick: () => this.handleOpenPrinter(item.idComprobante, item.tipo, '80mm'),
                        },
                        {
                          image: images.invoice,
                          tooltip: 'PDF Ticket 58mm',
                          label: 'PDF Ticket 58mm',
                          onClick: () => this.handleOpenPrinter(item.idComprobante, item.tipo, '58mm'),
                        },
                        {
                          image: images.xml,
                          tooltip: 'XML',
                          label: 'XML',
                          onClick: () => this.handleDownloadXml(item.idComprobante),
                        },
                        {
                          image: images.email,
                          tooltip: 'Enviar por Email',
                          label: 'Email',
                          onClick: () => this.handleSendEmail(item),
                        },
                        ...(item.tipo === 'fac' && item.anulacion !== 0
                          ? [
                            {
                              image: images.error,
                              tooltip: item.anulacion === 1 ? 'Comunicación de Baja' : 'Resumen Diario',
                              label: item.anulacion === 1 ? 'Com. Baja' : 'Resumen',
                              onClick: () => {
                                const id = item.idComprobante;
                                const num = item.serie + '-' + formatNumberWithZeros(item.numeracion);
                                item.anulacion === 1
                                  ? this.handleSendComunicacionDeBaja(id, num)
                                  : this.handleSendResumenDiario(id, num);
                              },
                            },
                          ]
                          : []),
                      ]}
                    />
                  </div>

                  <div>
                    {item.fecha}<br />
                    <span className="text-xs text-gray-500">{formatTime(item.hora)}</span>
                  </div>

                  <div>
                    <Link
                      to={getPathNavigation(item.tipo, item.idComprobante)}
                      className="text-blue-600 hover:underline font-medium"
                    >
                      {item.comprobante}<br />
                      <span className="font-mono">{item.serie}-{formatNumberWithZeros(item.numeracion)}</span>
                    </Link>
                  </div>

                  <div>
                    <div>{item.tipoDocumento} - {item.documento}</div>
                    <div className="text-xs text-gray-500">{item.informacion}</div>
                  </div>

                  <div>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${estadoSunatClass}`}>
                      {estadoSunatLabel}
                    </span>
                  </div>

                  <div className="text-center">
                    {this.renderEstado(item)}
                  </div>

                  <div>
                    {descripcion}
                  </div>
                </div>
              </div>
            );
          })
        }
      </div>
    );
  }

  render() {
    const { view } = this.state;

    return (
      <ContainerWrapper>
        <SpinnerView
          loading={this.state.initialLoad}
          message={this.state.initialMessage}
        >
          {/* <div className='d-flex flex-column align-items-center'>
            <p>No se pudo obtener los datos requeridos, comuníquese con su proveedor del sistema.</p>
            <Button
              className='btn-danger'>
              <i className='fa fa-refresh'></i> Recargar
            </Button>
          </div> */}
        </SpinnerView>

        <Title
          title="Comprobante de Pago Electrónico"
          subTitle="LISTA"
          handleGoBack={() => this.props.history.goBack()}
        />

        {/* Acciones principales + Toggle vista */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-wrap gap-3">
            <button
              onClick={this.loadInit}
              className={cn(
                "w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2",
                "bg-gray-200 text-gray-700 text-sm font-medium rounded",
                "hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 transition",
              )}
            >
              <i className="bi bi-arrow-clockwise"></i>
              Recargar Vista
            </button>
          </div>

          {/* Toggle view */}
          <div className="flex bg-gray-100 rounded p-1 gap-1">
            <button
              onClick={() => this.handleChangeView("tabla")}
              className={
                cn(
                  "flex-1 sm:flex-none flex items-center justify-center gap-1",
                  "text-sm font-medium",
                  "px-4 py-2",
                  "rounded-md transition ",
                  view === "tabla" ? "bg-white text-blue-600" : "text-gray-600 hover:text-gray-800",
                )
              }
            >
              <i className="bi bi-list-ul"></i>
              <span className="hidden sm:inline">Tabla</span>
            </button>
            <button
              onClick={() => this.handleChangeView("cuadricula")}
              className={
                cn(
                  "flex-1 sm:flex-none flex items-center justify-center gap-1",
                  "text-sm font-medium",
                  "px-4 py-2",
                  "rounded-md transition ",
                  view === "cuadricula" ? "bg-white text-blue-600" : "text-gray-600 hover:text-gray-800",
                )
              }
            >
              <i className="bi bi-grid-3x3"></i>
              <span className="hidden sm:inline">Cuadrícula</span>
            </button>
          </div>
        </div>

        {/* Leyenda de estados SUNAT */}
        <div className="mb-6 bg-blue-50 border border-blue-200 rounded p-4">
          <h4 className="font-medium text-blue-800 mb-3 flex items-center gap-2">
            <img src={images.sunat} alt="SUNAT" className="w-6 h-6" />
            Estados SUNAT
          </h4>
          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex items-center gap-1">
              <img src={images.accept} alt="Aceptado" className="w-5 h-5" />
              <span>Aceptado</span>
            </div>
            <div className="flex items-center gap-1">
              <img src={images.unable} alt="Rechazado" className="w-5 h-5" />
              <span>Rechazado</span>
            </div>
            <div className="flex items-center gap-1">
              <img src={images.reuse} alt="Pendiente" className="w-5 h-5" />
              <span>Pendiente de Envío</span>
            </div>
            <div className="flex items-center gap-1">
              <img src={images.error} alt="Anulado" className="w-5 h-5" />
              <span>Comunicación de Baja (Anulado)</span>
            </div>
          </div>
        </div>

        {/* Filtros de fechas, comprobante y estado */}
        <div className="flex flex-col gap-y-4 mb-4">
          <p className="text-gray-600 mt-1">
            Puedes los comprobantes electrónicos por fecha, tipo de comprobante, estado
            SUNAT y sucursal.
          </p>
        </div>

        {/* Filtros */}
        <div className="flex flex-col gap-y-4 mb-4">
          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <DatePicker
              value={this.state.fechaInicio}
              onChange={this.handleInputFechaInicio}
              placeholder="Fecha Inicio"
            />

            <DatePicker
              value={this.state.fechaFinal}
              onChange={this.handleInputFechaFinal}
              placeholder="Fecha Final"
            />

            <Select
              value={this.state.idComprobante}
              onValueChange={this.handleSelectComprobante}
            >
              <SelectTrigger>
                <SelectValue defaultValue="" placeholder="- COMPROBANTES -" />
              </SelectTrigger>

              <SelectContent>
                {this.state.comprobantes.map((item, index) => (
                  <SelectItem
                    key={index}
                    value={String(item.idComprobante)}
                  >
                    {item.nombre} - {item.serie}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={this.state.estado}
              onValueChange={this.handleSelectEstado}
            >
              <SelectTrigger>
                <SelectValue defaultValue="0" placeholder="- ESTADOS -" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem
                  key={"0"}
                  value={String("0")}
                >
                  - ESTADOS -
                </SelectItem>

                <SelectItem
                  key={"1"}
                  value={String("1")}
                >
                  POR DECLARAR
                </SelectItem>

                <SelectItem
                  key={"2"}
                  value={String("2")}
                >
                  POR ANULAR
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Barra de búsqueda */}
        <div className="w-full flex gap-4 mb-4">
          <div className="w-full">
            <Search
              group={true}
              iconLeft={<i className="bi bi-search text-gray-400"></i>}
              ref={this.refSearch}
              onSearch={this.searchText}
              placeholder="Ingrese número de comprobante o cliente..."
              theme="modern"
            />
          </div>

          <div className="w-full">
            <select
              value={this.state.idSucursal}
              onChange={this.handleSelectSucursal}
              className="w-full px-4 py-2 h-10 border border-gray-300 text-sm rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {this.state.sucursales.map((item, index) => (
                <option key={index} value={item.idSucursal}>
                  {item.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Render condicional: Tabla o Cuadrícula */}
        <div className={cn(
          view === "tabla" ? "rounded border overflow-hidden mt-6" : "space-y-6",
        )}>
          <div className={cn(
            view == "tabla" ? "block" : "hidden",
            "min-w-full"
          )}>
            {/* Header (solo visible en desktop) */}
            <div className={cn(
              "bg-gray-100 font-medium text-xs text-gray-500 uppercase tracking-wider"
            )}>
              <div className="grid grid-cols-[0.5fr_1.0fr_1.0fr_1.5fr_1.5fr_1.0fr_1.0fr_1.5fr] gap-x-3 py-3">
                <div className="text-center">#</div>
                <div className="text-center">Acciones</div>
                <div>Fecha</div>
                <div>Comprobante</div>
                <div>Cliente</div>
                <div className="text-center">Tipo</div>
                <div className="text-center">Estado SUNAT</div>
                <div>Observación</div>
              </div>
            </div>
          </div>

          {this.renderTable()}

          {/* ✅ Paginación única */}
          <Paginacion
            ref={this.refPaginacion}
            loading={this.state.loading}
            data={this.state.lista}
            totalPaginacion={this.state.totalPaginacion}
            paginacion={this.state.paginacion}
            fillTable={this.paginacionContext}
            restart={this.state.restart}
            theme="modern"
            className={
              cn(
                "py-3 bg-white border-gray-200 overflow-auto",
                view === "tabla"
                  ? "md:px-4 border-t"
                  : "md:px-6 border rounded"
              )
            }
          />
        </div>
      </ContainerWrapper>
    );
  }
}

CpeElectronicos.propTypes = {
  token: PropTypes.shape({
    userToken: PropTypes.shape({
      idUsuario: PropTypes.string.isRequired,
    }).isRequired,
    project: PropTypes.shape({
      idSucursal: PropTypes.string.isRequired,
    }).isRequired,
  }).isRequired,
  cpeSunatLista: PropTypes.shape({
    data: PropTypes.object,
    paginacion: PropTypes.object,
  }),
  setListaCpeSunatData: PropTypes.func,
  setListaCpeSunatPaginacion: PropTypes.func,
  history: PropTypes.oneOfType([PropTypes.object, PropTypes.array]),
  location: PropTypes.object,
  downloadFileAsync: PropTypes.func,
  emailAsync: PropTypes.func,
};

const mapStateToProps = (state) => {
  return {
    token: state.principal,
    empresa: state.predeterminado.empresa,
    cpeSunatLista: state.predeterminado.cpeSunatLista,
  };
};

const mapDispatchToProps = {
  setListaCpeSunatData,
  setListaCpeSunatPaginacion,
  downloadFileAsync,
  emailAsync,
};

const ConnectedCpeElectronicos = connect(
  mapStateToProps,
  mapDispatchToProps,
)(CpeElectronicos);

export default ConnectedCpeElectronicos;
