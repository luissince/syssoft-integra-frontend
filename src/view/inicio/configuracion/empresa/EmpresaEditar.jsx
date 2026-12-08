import React from 'react';
import PropTypes from 'prop-types';
import {
  convertNullText,
  keyNumberInteger,
  imageBase64,
  isText,
  isEmpty,
  convertFileBase64
} from '../../../../helper/utils.helper';
import { connect } from 'react-redux';
import ContainerWrapper from '@/components/Container';
import { images } from '../../../../helper';
import {
  getIdEmpresa,
  updateEmpresa,
} from '../../../../network/rest/principal.network';
import SuccessReponse from '../../../../model/class/response';
import ErrorResponse from '../../../../model/class/error-response';
import { CANCELED } from '../../../../model/types/types';
import { getRuc } from '../../../../network/rest/api-client';
import CustomComponent from '@/components/CustomComponent';
import Title from '../../../../components/Title';
import { SpinnerView } from '../../../../components/Spinner';
import { ImageUpload, MultiImages } from '../../../../components/Image';
import Button from '../../../../components/Button';
import Input from '../../../../components/Input';
import { downloadFileAsync } from '../../../../redux/downloadSlice';
import TextArea from '../../../../components/TextArea';
import { alertKit } from 'alert-kit';

/**
 * Componente que representa una funcionalidad específica.
 * @extends CustomComponent
 */
class EmpresaProceso extends CustomComponent {
  /**
   *
   * Constructor
   * @param {{loading: boolean}} props
   * @param {{msgLoading: string}} props
   * @param {{idEmpresa: string}} props
   * @param {{documento: string}} props
   * @param {{razonSocial: string}} props
   * @param {{nombreEmpresa: string}} props
   * @param {{email: string}} props
   * @param {{usuarioSolSunat: string}} props
   * @param {{claveSolSunat: string}} props
   * @param {{idApiSunat: string}} props
   * @param {{claveApiSunat: string}} props
   * @param {{certificado: string | object}} props
   * @param {{claveCertificado: string}} props
   * @param {{logo: object}} props
   * @param {{image: object}} props
   * @param {{icon: object}} props
   * @param {{banners: Array<object>}} props
   * @param {{numeroWhatsapp: string}} props
   * @param {{tituloWhatsapp: string}} props
   * @param {{mensajeWhatsapp: string}} props
   * @param {{informacion: string}} props
   * @param {{acercaNosotros: string}} props
   * @param {{politicasPrivacidad: string}} props
   * @param {{terminosCondiciones: string}} props
   * @param {{paginaWeb: string}} props
   * @param {{youTubePagina: string}} props
   * @param {{facebookPagina: string}} props
   * @param {{twitterPagina: string}} props
   * @param {{instagramPagina: string}} props
   * @param {{tiktokPagina: string}} props
   * @param {{idUsuario: string}} props
   */
  constructor(props) {
    super(props);

    this.state = {
      loading: true,
      msgLoading: "Cargando datos...",

      idEmpresa: "",
      documento: "",
      razonSocial: "",
      nombreEmpresa: "",
      email: "",

      usuarioSolSunat: "",
      claveSolSunat: "",

      idApiSunat: "",
      claveApiSunat: "",

      certificado: "Hacer click para seleccionar su archivo.",
      claveCertificado: "",
      certificadoInicio: "",
      certificadoExpiracion: "",

      notaSunat: "",
      tipoEnvio: false,

      logo: {
        src: images.noImage,
      },
      image: {
        src: images.noImage,
      },
      icon: {
        src: images.noImage,
      },

      banners: [],

      numeroWhatsapp: "",
      tituloWhatsapp: "",
      mensajeWhatsapp: "",
      ycloudApiKey: "",

      informacion: "",
      acercaNosotros: "",
      politicasPrivacidad: "",
      terminosCondiciones: "",

      lookPasswordEmail: false,
      lookPasswordSol: false,
      lookPasswordClave: false,
      lookPasswordClaveCertificado: false,

      paginaWeb: "",
      youTubePagina: "",
      facebookPagina: "",
      twitterPagina: "",
      instagramPagina: "",
      tiktokPagina: "",

      idUsuario: this.props.token.userToken.idUsuario,
    };

    this.refDocumento = React.createRef();
    this.refRazonSocial = React.createRef();

    this.refPasswordEmail = React.createRef();
    this.refPasswordSol = React.createRef();
    this.refPasswordClave = React.createRef();
    this.refPasswordClaveCertificado = React.createRef();

    this.refPaginaWeb = React.createRef();
    this.refYouTube = React.createRef();
    this.refFacebook = React.createRef();
    this.refTwitter = React.createRef();
    this.refInstagram = React.createRef();
    this.refTiktok = React.createRef();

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

  componentDidMount() {
    const url = this.props.location.search;
    const idEmpresa = new URLSearchParams(url).get("idEmpresa");
    if (isText(idEmpresa)) {
      this.loadingData(idEmpresa);
    } else {
      this.props.history.goBack();
    }

    this.refDocumento.current.focus();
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

  loadingData = async (id) => {
    const params = {
      idEmpresa: id,
    };

    const response = await getIdEmpresa(params, this.abortController.signal);

    if (response instanceof SuccessReponse) {
      const empresa = response.data;

      this.setState({
        idEmpresa: empresa.idEmpresa,

        documento: empresa.documento,
        razonSocial: empresa.razonSocial,
        nombreEmpresa: empresa.nombreEmpresa,
        email: empresa.email,

        usuarioSolSunat: empresa.usuarioSolSunat ?? "",
        claveSolSunat: empresa.claveSolSunat ?? "",

        idApiSunat: empresa.idApiSunat ?? "",
        claveApiSunat: empresa.claveApiSunat ?? "",

        certificado: empresa.certificadoSunat,
        claveCertificado: empresa.claveCertificadoSunat ?? "",
        certificadoInicio: empresa.certificadoInicio,
        certificadoExpiracion: empresa.certificadoExpiracion,

        notaSunat: empresa.notaSunat ?? "",
        tipoEnvio: empresa.tipoEnvio === 1 ? true : false,

        logo: empresa.rutaLogo ?? { src: images.noImage },
        image: empresa.rutaImage ?? { src: images.noImage },
        icon: empresa.rutaIcon ?? { src: images.noImage },
        banners: empresa.banners ?? [],

        numeroWhatsapp: empresa.numeroWhatsapp ?? "",
        tituloWhatsapp: empresa.tituloWhatsapp ?? "",
        mensajeWhatsapp: empresa.mensajeWhatsapp ?? "",
        ycloudApiKey: empresa.ycloudApiKey ?? "",

        informacion: empresa.informacion ?? "",
        acercaNosotros: empresa.acercaNosotros ?? "",
        politicasPrivacidad: empresa.politicasPrivacidad ?? "",
        terminosCondiciones: empresa.terminosCondiciones ?? "",

        paginaWeb: empresa.paginaWeb,
        youTubePagina: empresa.youTubePagina,
        facebookPagina: empresa.facebookPagina,
        twitterPagina: empresa.twitterPagina,
        instagramPagina: empresa.instagramPagina,
        tiktokPagina: empresa.tiktokPagina,

        loading: false,
      });
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      this.setState({
        msgModal: response.getMessage(),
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

  async handleGetApiSunat() {
    if (isEmpty(this.state.documento)) {
      this.refDocumento.current.focus();
      return;
    }

    if (this.state.documento.length !== 11) {
      this.refDocumento.current.focus();
      return;
    }

    this.setState({
      loading: true,
      msgLoading: 'Consultando número de RUC...',
    });

    const { success, data, message, type } = await getRuc(this.state.documento);

    if (!success) {
      if (type === CANCELED) return;

      alertKit.warning({
        title: "Configuración",
        message: message,
      }, () => {
        this.setState({
          loading: false,
        });
      });
      return;
    }

    this.setState({
      documento: convertNullText(data.ruc),
      razonSocial: convertNullText(data.razonSocial),
      loading: false,
    });
  }

  handleLookPasswordEmail = () => {
    this.setState({ lookPasswordEmail: !this.state.lookPasswordEmail }, () => {
      this.refPasswordEmail.current.focus();
    });
  };

  handleLookPasswordSol = () => {
    this.setState({ refPasswordSol: !this.state.refPasswordSol }, () => {
      this.refPasswordSol.current.focus();
    });
  };

  handleLookPasswordApiSunat = () => {
    this.setState({ lookPasswordClave: !this.state.lookPasswordClave }, () => {
      this.refPasswordClave.current.focus();
    });
  };

  handleLookPasswordCertificado = () => {
    this.setState({
      lookPasswordClaveCertificado: !this.state.lookPasswordClaveCertificado,
    }, () => {
      this.refPasswordClaveCertificado.current.focus();
    });
  };

  /**
   * Funcion para manejar el archivo de certificado
   * @param {*} event 
   * @returns {Promise<void>}
   */
  handleFileCertificado = async (event) => {
    const files = event.target.files;

    if (isEmpty(files)) {
      this.setState({
        certificado: 'Hacer click para seleccionar su archivo.'
      });
      return;
    }

    const certificado = await convertFileBase64(files);

    if (!certificado) {
      alertKit.warning({
        title: 'Empresa',
        message: 'Error en subir el certificado.',
      });
      return;
    }

    this.setState({
      certificado: {
        ...certificado,
        nombre: certificado.name,
      }
    });

    event.target.value = null;
  };


  // ------------------------------------------------------------------------
  // Eventos para manejo de imagenes
  // ------------------------------------------------------------------------

  handleFileLogo = async (event) => {
    const files = event.currentTarget.files;

    if (isEmpty(files)) {
      this.setState({
        logo: {
          url: images.noImage,
        },
      });
      return;
    }

    const file = files[0];
    let url = URL.createObjectURL(file);
    const imageSend = await imageBase64(file);

    if (!imageSend) {
      alertKit.warning({
        title: 'Empresa',
        message: 'Error en obtener la imagen.',
      });
      return;
    }

    if (imageSend.size > 500) {
      alertKit.warning({
        title: 'Logo repote',
        message:
          'El logo del reporte ' +
          file.name +
          ' no debe superar los 500KB(Kilobytes).',
      });
      return;
    }

    this.setState({
      logo: {
        ...imageSend,
        url,
      },
    });

    event.target.value = null;
  };

  handleFileImage = async (event) => {
    const files = event.currentTarget.files;

    if (isEmpty(files)) {
      this.setState({
        image: {
          url: images.noImage,
        },
      });
      return;
    }

    const file = files[0];
    let url = URL.createObjectURL(file);
    const imageSend = await imageBase64(file);

    if (!imageSend) {
      alertKit.warning({
        title: 'Empresa',
        message: 'Error en obtener la imagen.',
      });
      return;
    }


    if (imageSend.size > 500) {
      alertKit.warning({
        title: 'Logo pagina web',
        message:
          'El logo pagina web ' +
          file.name +
          ' no debe superar los 500KB(Kilobytes).',
      });
      return;
    }

    this.setState({
      image: {
        ...imageSend,
        url,
      },
    });


    event.target.value = null;
  };

  handleFileIcon = async (event) => {
    const files = event.currentTarget.files;

    if (isEmpty(files)) {
      this.setState({
        icon: {
          url: images.noImage,
        },
      });
      return;
    }

    const file = files[0];
    let url = URL.createObjectURL(file);
    const imageSend = await imageBase64(file);

    if (!imageSend) {
      alertKit.warning({
        title: 'Empresa',
        message: 'Error en obtener la imagen.',
      });
      return;
    }


    if (imageSend.size > 200) {
      alertKit.warning({
        title: 'Icono',
        message:
          'El icono ' + file.name + ' no debe superar los 200KB(Kilobytes).',
      });
      return;
    }

    this.setState({
      icon: {
        ...imageSend,
        url,
      },
    });

    event.target.value = null;
  };

  handleClearLogo = () => {
    this.setState({
      logo: {
        url: images.noImage,
      },
    });
  };

  handleClearImage = () => {
    this.setState({
      image: {
        url: images.noImage,
      },
    });
  };

  handleClearIcono = () => {
    this.setState({
      icon: {
        url: images.noImage,
      },
    });
  };

  handleDownload(url) {
    if (isEmpty(url)) return;

    this.props.downloadFileAsync({
      payload: {
        method: 'GET',
        url,
      },
    });
  }

  // ------------------------------------------------------------------------
  // Eventos para manejo de los banners
  // ------------------------------------------------------------------------

  handleSelectBanners = (banners) => {
    this.setState({ banners: banners });
  };

  handleRemoveBanners = (banners) => {
    this.setState({ banners: banners });
  };

  // ------------------------------------------------------------------------
  // Evento para editar empresa
  // ------------------------------------------------------------------------

  handleGuardar = async () => {
    if (isEmpty(this.state.documento)) {
      alertKit.warning({
        title: 'Empresa',
        message: 'Ingrese el número de documento.',
        onClose: () => {
          this.refDocumento.current.focus();
        },
      });
      return;
    }

    if (isEmpty(this.state.razonSocial)) {
      alertKit.warning({
        title: 'Empresa',
        message: 'Ingrese la razón social.',
        onClose: () => {
          this.refRazonSocial.current.focus();
        },
      });
      return;
    }

    const accept = await alertKit.question({
      title: 'Empresa',
      message: '¿Estás seguro de continuar?',
      acceptButton: {
        html: "<i class='fa fa-check'></i> Aceptar",
      },
      cancelButton: {
        html: "<i class='fa fa-close'></i> Cancelar",
      },
    });

    if (accept) {
      await this.handleGuardarProcess();
    }
  };

  handleGuardarProcess = async () => {
    alertKit.loading({
      message: 'Procesando información...',
    });

    const data = {
      documento: this.state.documento.trim(),
      razonSocial: this.state.razonSocial.trim(),
      nombreEmpresa: this.state.nombreEmpresa.trim(),
      email: this.state.email.trim(),

      usuarioSolSunat: this.state.usuarioSolSunat.trim(),
      claveSolSunat: this.state.claveSolSunat.trim(),

      idApiSunat: this.state.idApiSunat.trim(),
      claveApiSunat: this.state.claveApiSunat.trim(),

      certificado: this.state.certificado,
      claveCertificado: this.state.claveCertificado,

      notaSunat: this.state.notaSunat.trim(),

      logo: this.state.logo,
      image: this.state.image,
      icon: this.state.icon,
      banners: this.state.banners,

      numeroWhatsapp: this.state.numeroWhatsapp.trim(),
      tituloWhatsapp: this.state.tituloWhatsapp.trim(),
      mensajeWhatsapp: this.state.mensajeWhatsapp.trim(),
      ycloudApiKey: this.state.ycloudApiKey.trim(),

      informacion: this.state.informacion.trim(),
      acercaNosotros: this.state.acercaNosotros.trim(),
      politicasPrivacidad: this.state.politicasPrivacidad.trim(),
      terminosCondiciones: this.state.terminosCondiciones.trim(),

      paginaWeb: this.state.paginaWeb.trim(),
      youTubePagina: this.state.youTubePagina.trim(),
      facebookPagina: this.state.facebookPagina.trim(),
      twitterPagina: this.state.twitterPagina.trim(),
      instagramPagina: this.state.instagramPagina.trim(),
      tiktokPagina: this.state.tiktokPagina.trim(),

      idUsuario: this.state.idUsuario,
      idEmpresa: this.state.idEmpresa,
    };

    const response = await updateEmpresa(data);

    if (response instanceof SuccessReponse) {
      alertKit.success({
        title: 'Empresa',
        message: response.data,
      }, () => {
        this.props.history.goBack();
      });
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      alertKit.error({
        title: 'Empresa',
        message: response.getMessage(),
      }, () => {
        this.setState({
          loading: false,
        });
      });
    }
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

  render() {
    return (
      <ContainerWrapper>
        <SpinnerView
          loading={this.state.loading}
          message={this.state.msgLoading}
        />

        <Title
          title="Empresa"
          subTitle="EDITAR"
          handleGoBack={() => this.props.history.goBack()}
        />

        <div className="flex flex-col gap-3">
          {/* ===================== 1 ======================= */}
          <div>
            <h6>
              <p className="badge badge-primary">1</p> Información General
            </h6>

            <div className="dropdown-divider"></div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="w-full">
                  <Input
                    group={true}
                    label={
                      <label>
                        Ruc ({this.state.documento.length}): <i className="fa fa-asterisk text-danger small"></i>
                      </label>
                    }
                    placeholder="10909000223"
                    ref={this.refDocumento}
                    value={this.state.documento}
                    onChange={(event) =>
                      this.setState({ documento: event.target.value })
                    }
                    onKeyDown={keyNumberInteger}
                    buttonRight={
                      <Button
                        className="btn-outline-secondary"
                        onClick={() => this.handleGetApiSunat()}
                      >
                        <img src={images.sunat} alt="Sunat" width="12" />
                      </Button>
                    }
                  />
                </div>

                <div className="w-full">
                  <Input
                    label={
                      <label>
                        Razón Social: <i className="fa fa-asterisk text-danger small"></i>
                      </label>
                    }
                    placeholder="Ingrese la razón social"
                    ref={this.refRazonSocial}
                    value={this.state.razonSocial}
                    onChange={(event) =>
                      this.setState({ razonSocial: event.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <div className="w-full">
                  <Input
                    label={
                      <label>
                        Nombre Comercial: <i className="fa fa-asterisk text-danger small"></i>
                      </label>
                    }
                    placeholder="Ingrese el nombre comercial"
                    value={this.state.nombreEmpresa}
                    onChange={(event) =>
                      this.setState({ nombreEmpresa: event.target.value })
                    }
                  />
                </div>

                <div className="w-full">
                  <Input
                    label={<label>Email:</label>}
                    placeholder="Ingrese el nombre comercial"
                    value={this.state.email}
                    onChange={(event) => this.setState({ email: event.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ===================== 2 ======================= */}
          <div>
            <h6>
              <p className="badge badge-primary">2</p> Credenciales para
              envio de comprobantes electrónicos a SUNAT
            </h6>

            <div className="dropdown-divider"></div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="w-full">
                  <Input
                    label={
                      <label>
                        Usuario Sol(<small>Para el envío a Sunat</small>):
                        <i className="fa fa-asterisk text-danger small"></i>
                      </label>
                    }
                    placeholder="Usurio secundario"
                    value={this.state.usuarioSolSunat}
                    onChange={(event) =>
                      this.setState({ usuarioSolSunat: event.target.value })
                    }
                  />
                </div>

                <div className="w-full">
                  <Input
                    group={true}
                    label={
                      <label>
                        Clave Sol(<small>Para el envío a Sunat</small>):
                        <i className="fa fa-asterisk text-danger small"></i>
                      </label>
                    }
                    placeholder="********"
                    ref={this.refPasswordSol}
                    value={this.state.claveSolSunat}
                    onChange={(event) =>
                      this.setState({ claveSolSunat: event.target.value })
                    }
                    type={this.state.refPasswordSol ? 'text' : 'password'}
                    buttonRight={
                      <Button
                        className="btn-outline-secondary"
                        onClick={this.handleLookPasswordSol}
                      >
                        <i
                          className={
                            this.state.refPasswordSol
                              ? 'fa fa-eye'
                              : 'fa fa-eye-slash'
                          }
                        ></i>
                      </Button>
                    }
                  />
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <div className="w-full">
                  <Input
                    label={
                      <label>
                        Id Api Sunat(<small>Para el envío de guía de remisión</small>): <i className="fa fa-asterisk text-danger small"></i>
                      </label>
                    }
                    placeholder="Usurio Api Sunat"
                    value={this.state.idApiSunat}
                    onChange={(event) =>
                      this.setState({ idApiSunat: event.target.value })
                    }
                  />
                </div>

                <div className="w-full">
                  <Input
                    group={true}
                    label={
                      <label>
                        Clave Api Sunat(
                        <small>Para el envío de guía de remisión</small>):
                        <i className="fa fa-asterisk text-danger small"></i>
                      </label>
                    }
                    placeholder="********"
                    ref={this.refPasswordClave}
                    value={this.state.claveApiSunat}
                    onChange={(event) =>
                      this.setState({ claveApiSunat: event.target.value })
                    }
                    type={this.state.lookPasswordClave ? 'text' : 'password'}
                    buttonRight={
                      <Button
                        className="btn-outline-secondary"
                        onClick={this.handleLookPasswordApiSunat}
                      >
                        <i
                          className={
                            this.state.lookPasswordClave
                              ? 'fa fa-eye'
                              : 'fa fa-eye-slash'
                          }
                        ></i>
                      </Button>
                    }
                  />
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <div className="w-full">
                  <Input
                    label="Fecha de inicio del certificado digital:"
                    defaultValue={this.state.certificadoInicio}
                    readOnly
                  />
                </div>

                <div className="w-full">
                  <Input
                    label="Fecha de vencimiento del certificado digital:"
                    defaultValue={this.state.certificadoExpiracion}
                    readOnly
                  />
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <div className="w-full">
                  <label>Seleccionar Archivo (.p12, .pfx u otros):</label>
                  <input
                    type="file"
                    id="fileCertificado"
                    accept=".p12,.pfx"
                    className="display-none"
                    onChange={this.handleFileCertificado}
                  />
                  <label
                    htmlFor={'fileCertificado'}
                    className="form-control cursor-pointer"
                  >
                    {this.state.certificado?.nombre || "Seleccione un archivo"}
                  </label>
                </div>

                <div className="w-full">
                  <Input
                    group={true}
                    label={
                      <label>
                        Contraseña de tu Certificado:
                        <i className="fa fa-asterisk text-danger small"></i>
                      </label>
                    }
                    placeholder="********"
                    ref={this.refPasswordClaveCertificado}
                    value={this.state.claveCertificado}
                    onChange={(event) =>
                      this.setState({ claveCertificado: event.target.value })
                    }
                    type={
                      this.state.lookPasswordClaveCertificado ? 'text' : 'password'
                    }
                    buttonRight={
                      <Button
                        className="btn-outline-secondary"
                        onClick={this.handleLookPasswordCertificado}
                      >
                        <i
                          className={
                            this.state.lookPasswordClaveCertificado
                              ? 'fa fa-eye'
                              : 'fa fa-eye-slash'
                          }
                        ></i>
                      </Button>
                    }
                  />
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <div className="w-full">
                  <TextArea
                    label={<label>Nota de Sunat:</label>}
                    rows={1}
                    placeholder="Ingrese la nota de Sunat"
                    value={this.state.notaSunat}
                    onChange={(event) =>
                      this.setState({ notaSunat: event.target.value })
                    }
                  />
                </div>

                <div className="w-full">
                  <Input
                    label="Tipo de envío a Sunat:"
                    defaultValue={this.state.tipoEnvio ? "Producción" : "Test"}
                    readOnly
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ===================== 3 ======================= */}
          <div>
            <h6>
              <p className="badge badge-primary">3</p> Imagens para uso en
              la página web y reportes
            </h6>

            <div className="dropdown-divider"></div>

            <div className="flex flex-col md:flex-row gap-3">
              <div className="w-full md:w-1/3">
                <ImageUpload
                  className="w-full flex flex-col items-center text-center gap-2"
                  label={
                    <p className="font-bold text-base">Logo reporte</p>
                  }
                  subtitle={
                    <div>
                      <p>Para mostrar en los reportes.</p>
                      <span className="text-red-500 text-sm">
                        La imagen no debe superar los 500KB(Kilobytes).
                      </span>
                    </div>
                  }
                  imageUrl={this.state.logo.url}
                  defaultImage={images.imagen}
                  alt="Logo reporte"
                  inputId="fileLogo"
                  accept=".png,.jpg,.jpeg,.gif,.webp,.ico"
                  onChange={this.handleFileLogo}
                  onClear={this.handleClearLogo}
                  onDownload={() => this.handleDownload(this.state.logo.url)}
                />
              </div>

              <div className="w-full md:w-1/3">
                <ImageUpload
                  className="w-full flex flex-col items-center text-center gap-2"
                  label={
                    <p className="font-bold text-base">Logo pagina web</p>
                  }
                  subtitle={
                    <div>
                      <p> Para mostrar en la página web</p>
                      <span className="text-red-500 text-sm">
                        La imagen no debe superar los 500KB(Kilobytes).
                      </span>
                    </div>
                  }
                  imageUrl={this.state.image.url}
                  defaultImage={images.imagen}
                  alt="Logo pagina web"
                  inputId="fileImage"
                  accept=".png,.jpg,.jpeg,.gif,.webp,.ico"
                  onChange={this.handleFileImage}
                  onClear={this.handleClearImage}
                  onDownload={() => this.handleDownload(this.state.image.url)}
                />
              </div>

              <div className="w-full md:w-1/3">
                <ImageUpload
                  className="w-full flex flex-col items-center text-center gap-2"
                  label={
                    <p className="font-bold text-base">Icono</p>
                  }
                  subtitle={
                    <div>
                      <p> Para mostrar como favicon de la página web.</p>
                      <span className="text-red-500 text-sm">
                        La imagen no debe superar los 200KB(Kilobytes).
                      </span>
                    </div>
                  }
                  imageUrl={this.state.icon.url}
                  defaultImage={images.imagen}
                  alt="Icono de la empresa"
                  inputId="fileIcon"
                  accept=".png,.jpg,.jpeg,.gif,.webp,.ico"
                  onChange={this.handleFileIcon}
                  onClear={this.handleClearIcono}
                  onDownload={() => this.handleDownload(this.state.icon.url)}
                />
              </div>
            </div>
          </div>

          {/* ===================== 4 ======================= */}
          <div>
            <h6>
              <p className="badge badge-primary">4</p> Imagenes para el
              banner de la página web
            </h6>

            <div className="dropdown-divider"></div>

            <div>
              <label>
                Agregar las imagenes para el banner.
                <b className="text-danger">
                  Las imagenes no debe superar los 1MB(Megabyte).
                </b>
              </label>
              <label>
                Las imágenes deben tener un tamaño de <b>1440 x 800 píxeles</b>{' '}
                para que se visualicen correctamente en la página web (formato
                recomendado *.webp).
              </label>
            </div>

            <MultiImages
              maxSizeKB={1024}
              width={1440}
              height={800}
              images={this.state.banners}
              handleSelectImages={this.handleSelectBanners}
              handleRemoveImages={this.handleRemoveBanners}
            />
          </div>

          {/* ===================== 5 ======================= */}
          <div>
            <h6>
              <p className="badge badge-primary">5</p> Datos para
              comunicación con la platadorma Whatsapp
            </h6>

            <div className="dropdown-divider"></div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="w-full">
                  <Input
                    label={
                      <label>
                        Número de WhatsApp:
                        <i className="fa fa-asterisk text-danger small"></i>
                      </label>
                    }
                    placeholder="51999000999"
                    value={this.state.numeroWhatsapp}
                    onChange={(event) =>
                      this.setState({ numeroWhatsapp: event.target.value })
                    }
                  />
                </div>

                <div className="w-full">
                  <Input
                    label={
                      <label>
                        Título del modal WhatsApp:
                        <i className="fa fa-asterisk text-danger small"></i>
                      </label>
                    }
                    placeholder="Hola, ¿podemos hacer algo?"
                    value={this.state.tituloWhatsapp}
                    onChange={(event) =>
                      this.setState({ tituloWhatsapp: event.target.value })
                    }
                  />
                </div>
              </div>

              <div className="w-full">
                <TextArea
                  label={<label>Mensaje de WhatsApp:</label>}
                  rows={4}
                  placeholder="Mensaje de WhatsApp que acompañará a la solicitud"
                  value={this.state.mensajeWhatsapp}
                  onChange={(event) =>
                    this.setState({ mensajeWhatsapp: event.target.value })
                  }
                />
              </div>

              <div className="w-full">
                <Input
                  label={<label>Clave de Ycloud:</label>}
                  placeholder="Clave de Ycloud que acompañará a la solicitud"
                  value={this.state.ycloudApiKey}
                  onChange={(event) =>
                    this.setState({ ycloudApiKey: event.target.value })
                  }
                />
              </div>
            </div>
          </div>

          {/* ===================== 6 ======================= */}
          <div>
            <h6>
              <p className="badge badge-primary">6</p> Información para
              mostrar en la pagina web
            </h6>

            <div className="dropdown-divider"></div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="w-full">
                  <TextArea
                    label={<label>Información:</label>}
                    rows={8}
                    placeholder="Ingrese un resumen de la empresa"
                    value={this.state.informacion}
                    onChange={(event) =>
                      this.setState({ informacion: event.target.value })
                    }
                  />
                </div>

                <div className="w-full">
                  <TextArea
                    label={<label>Acerca de Nosotros:</label>}
                    rows={8}
                    placeholder="Ingrese la información de Acerca de Nosotros"
                    value={this.state.acercaNosotros}
                    onChange={(event) =>
                      this.setState({ acercaNosotros: event.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <div className="w-full">
                  <TextArea
                    label={<label>Políticas de Privacidad:</label>}
                    rows={8}
                    placeholder="Ingrese su políticas de privacidad"
                    value={this.state.politicasPrivacidad}
                    onChange={(event) =>
                      this.setState({ politicasPrivacidad: event.target.value })
                    }
                  />
                </div>

                <div className="w-full">
                  <TextArea
                    label={<label>Terminos y Condiciones:</label>}
                    rows={8}
                    placeholder="Ingrese sus terminos y condiciones"
                    value={this.state.terminosCondiciones}
                    onChange={(event) =>
                      this.setState({ terminosCondiciones: event.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <div className="w-full">
                  <Input
                    label={<label>Página Web:</label>}
                    placeholder="Ingrese la url de la cuenta"
                    ref={this.refPaginaWeb}
                    value={this.state.paginaWeb}
                    onChange={(event) =>
                      this.setState({ paginaWeb: event.target.value })
                    }
                  />
                </div>

                <div className="w-full">
                  <Input
                    label={<label>Cuetan de YouTube:</label>}
                    placeholder="Ingrese la url de la cuenta"
                    ref={this.refYouTube}
                    value={this.state.youTubePagina}
                    onChange={(event) =>
                      this.setState({ youTubePagina: event.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <div className="w-full">
                  <Input
                    label={<label>Cuenta de Facebook:</label>}
                    placeholder="Ingrese la url de la cuenta"
                    ref={this.refFacebook}
                    value={this.state.facebookPagina}
                    onChange={(event) =>
                      this.setState({ facebookPagina: event.target.value })
                    }
                  />
                </div>

                <div className="w-full">
                  <Input
                    label={<label>Cuenta de Twitter:</label>}
                    placeholder="Ingrese la url de la cuenta"
                    ref={this.refTwitter}
                    value={this.state.twitterPagina}
                    onChange={(event) =>
                      this.setState({ twitterPagina: event.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <div className="w-full">
                  <Input
                    label={<label>Cuenta de Instagram:</label>}
                    placeholder="Ingrese la url de la cuenta"
                    ref={this.refInstagram}
                    value={this.state.instagramPagina}
                    onChange={(event) =>
                      this.setState({ instagramPagina: event.target.value })
                    }
                  />
                </div>

                <div className="w-full">
                  <Input
                    label={<label>Cuenta de TikTok:</label>}
                    placeholder="Ingrese la url de la cuenta"
                    ref={this.refTiktok}
                    value={this.state.tiktokPagina}
                    onChange={(event) =>
                      this.setState({ tiktokPagina: event.target.value })
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ===================== Botones ===================== */}
          <div className="flex gap-3">
            <Button className="btn-warning" onClick={this.handleGuardar}>
              <i className="fa fa-save"></i> Guardar
            </Button>
            <Button
              className="btn-danger"
              onClick={() => this.props.history.goBack()}
            >
              <i className="fa fa-close"></i> Cerrar
            </Button>
          </div>
        </div>
      </ContainerWrapper>
    );
  }
}

EmpresaProceso.propTypes = {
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
  location: PropTypes.shape({
    search: PropTypes.string,
  }),
  downloadFileAsync: PropTypes.func,
};

const mapStateToProps = (state) => {
  return {
    token: state.principal,
  };
};

const mapDispatchToProps = { downloadFileAsync };

const ConnectedEmpresaProceso = connect(
  mapStateToProps,
  mapDispatchToProps,
)(EmpresaProceso);

export default ConnectedEmpresaProceso;
