import React from 'react';
import {
  isText,
  isEmpty,
  keyNumberPhone,
  imageBase64,
} from '../../../../helper/utils.helper';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import ContainerWrapper from '../../../../components/Container';
import { images } from '../../../../helper';
import {
  getUbigeo,
  getIdSucursal,
  updateSucursal,
} from '../../../../network/rest/principal.network';
import SuccessReponse from '../../../../model/class/response';
import ErrorResponse from '../../../../model/class/error-response';
import { CANCELED } from '../../../../model/types/types';
import SearchInput from '../../../../components/SearchInput';
import CustomComponent from '@/components/CustomComponent';
import Title from '../../../../components/Title';
import { SpinnerView } from '../../../../components/Spinner';
import Row from '../../../../components/Row';
import Column from '../../../../components/Column';
import { ImageUpload } from '../../../../components/Image';
import Button from '../../../../components/Button';
import Input from '../../../../components/Input';
import { Switches } from '../../../../components/Checks';
import { downloadFileAsync } from '../../../../redux/downloadSlice';
import TextArea from '../../../../components/TextArea';
import { alertKit } from 'alert-kit';

/**
 * Componente que representa una funcionalidad específica.
 * @extends CustomComponent
 */
class SucursalEditar extends CustomComponent {

  constructor(props) {
    super(props);
    this.state = {
      loading: true,
      msgLoading: 'Cargando datos...',

      idSucursal: '',
      nombre: '',
      telefono: '',
      celular: '',
      email: '',

      codigoAnexo: '',
      direcion: '',
      idUbigeo: '',
      googleMaps: '',
      horarioAtencion: '',
      principal: false,
      estado: true,

      imagen: {
        url: images.noImage,
      },

      ubigeos: [],

      idUsuario: this.props.token.userToken.idUsuario,
    };

    this.refNombre = React.createRef();
    this.refTelefono = React.createRef();
    this.refCelular = React.createRef();
    this.refEmail = React.createRef();
    this.refDireccion = React.createRef();
    this.refUbigeo = React.createRef();
    this.refValueUbigeo = React.createRef();

    this.abortController = new AbortController();
  }

  componentDidMount() {
    const url = this.props.location.search;
    const idSucursal = new URLSearchParams(url).get('idSucursal');
    if (isText(idSucursal)) {
      this.loadingData(idSucursal);
    } else {
      this.props.history.goBack();
    }
  }

  async loadingData(id) {
    const [sucursal] = await Promise.all([this.fetchIdSucursal(id)]);

    const ubigeo = {
      idUbigeo: sucursal.idUbigeo,
      departamento: sucursal.departamento,
      provincia: sucursal.provincia,
      distrito: sucursal.distrito,
      ubigeo: sucursal.ubigeo,
    };

    this.handleSelectItemUbigeo(ubigeo);

    this.setState({
      idSucursal: id,
      nombre: sucursal.nombre,
      telefono: sucursal.telefono,
      celular: sucursal.celular,
      email: sucursal.email,
      codigoAnexo: sucursal.codigoAnexo,
      direcion: sucursal.direccion,
      googleMaps: sucursal.googleMaps,
      horarioAtencion: sucursal.horarioAtencion,
      principal: sucursal.principal === 1 ? true : false,
      estado: sucursal.estado === 1 ? true : false,
      idUbigeo: sucursal.idUbigeo.toString(),
      imagen: sucursal.imagen ?? {
        url: images.noImage,
      },
      loading: false,
    });
  }

  componentWillUnmount() {
    this.abortController.abort();
  }

  async fetchIdSucursal(id) {
    const params = {
      idSucursal: id,
    };

    const response = await getIdSucursal(params, this.abortController.signal);

    if (response instanceof SuccessReponse) {
      return response.data;
    }

    if (response instanceof ErrorResponse) {
      if (response.getType() === CANCELED) return;

      return null;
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

  //------------------------------------------------------------------------------------------
  // Eventos de la imagen
  //------------------------------------------------------------------------------------------
  handleFileImage = async (event) => {
    const files = event.currentTarget.files;

    if (isEmpty(files)) {
      this.setState({
        imagen: {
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
        title: 'Sucursal',
        message: 'Error en subir la imagen',
      });
      return;
    }

    if (imageSend.size > 500) {
      alertKit.warning({
        title: 'Sucursal',
        message: 'La imagen a subir tiene que ser menor a 500 KB.',
      });
      return;
    }

    this.setState({
      imagen: {
        ...imageSend,
        url: url,
      },
    });

    event.target.value = null;
  };

  handleClearImage = () => {
    this.setState({
      imagen: {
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

  //------------------------------------------------------------------------------------------
  // Filtrar ubigeo
  //------------------------------------------------------------------------------------------

  handleClearInputaUbigeo = () => {
    this.setState({ ubigeos: [], idUbigeo: '' });
  };

  handleFilterUbigeo = async (text) => {
    const searchWord = text;
    this.setState({ idUbigeo: '' });

    if (isEmpty(searchWord)) {
      this.setState({ ubigeos: [] });
      return;
    }

    const params = {
      filtrar: searchWord,
    };

    const ubigeos = await this.fetchFiltrarUbigeo(params);

    this.setState({
      ubigeos: ubigeos,
    });
  };

  handleSelectItemUbigeo = (value) => {
    this.refUbigeo.current.initialize(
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
      ubigeos: [],
      idUbigeo: value.idUbigeo,
    });
  };

  handleGuardar = async () => {
    if (isEmpty(this.state.nombre)) {
      alertKit.warning({
        title: 'Sucursal',
        message: 'Ingrese el nombre del sucursal.',
        onClose: () => {
          this.refNombre.current.focus();
        },
      });
      return;
    }

    if (isEmpty(this.state.direcion)) {
      alertKit.warning({
        title: 'Sucursal',
        message: 'Ingrese la dirección del sucursal.',
        onClose: () => {
          this.refDireccion.current.focus();
        },
      });
      return;
    }

    if (isEmpty(this.state.idUbigeo)) {
      alertKit.warning({
        title: 'Sucursal',
        message: 'Ingrese su ubigeo.',
        onClose: () => {
          this.refValueUbigeo.current.focus();
        },
      });
      return;
    }

    const accept = await alertKit.question({
      title: 'Sucursal',
      message: '¿Está seguro de continuar?',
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

      const data = {
        //datos
        nombre: this.state.nombre.trim(),
        telefono: this.state.telefono.trim(),
        celular: this.state.celular.trim(),
        email: this.state.email.trim(),
        codigoAnexo: this.state.codigoAnexo.trim(),
        direccion: this.state.direcion.trim(),
        idUbigeo: this.state.idUbigeo,
        googleMaps: this.state.googleMaps,
        horarioAtencion: this.state.horarioAtencion.trim(),
        principal: this.state.principal,
        estado: this.state.estado,
        imagen: this.state.imagen,
        idUsuario: this.state.idUsuario,
        idSucursal: this.state.idSucursal,
      };

      const response = await updateSucursal(data);

      if (response instanceof SuccessReponse) {
        alertKit.success({
          title: 'Sucursal',
          message: response.data,
          onClose: () => {
            this.props.history.goBack();
          },
        });
      }

      if (response instanceof ErrorResponse) {
        if (response.getType() === CANCELED) return;

        alertKit.warning({
          title: 'Sucursal',
          message: response.getMessage(),
        });
      }
    }
  };

  render() {
    return (
      <ContainerWrapper>
        <SpinnerView
          loading={this.state.loading}
          message={this.state.msgLoading}
        />

        <Title
          title="Sucursal"
          subTitle="EDITAR"
          handleGoBack={() => this.props.history.goBack()}
        />

        <Row>
          <Column className="col-lg-8 col-md-6 col-12" formGroup={true}>
            <Row>
              <Column formGroup={true}>
                <Input
                  autoFocus={true}
                  label={
                    <label>
                      Nombre:{' '}
                      <i className="fa fa-asterisk text-danger small"></i>
                    </label>
                  }
                  ref={this.refNombre}
                  value={this.state.nombre}
                  onChange={(event) =>
                    this.setState({ nombre: event.target.value })
                  }
                  placeholder="Ingrese el nombre ..."
                />
              </Column>
            </Row>

            <Row>
              <Column className={'col-md-6'} formGroup={true}>
                <Input
                  label={'N° de Teléfono:'}
                  ref={this.refTelefono}
                  value={this.state.telefono}
                  onChange={(event) =>
                    this.setState({ telefono: event.target.value })
                  }
                  onKeyDown={keyNumberPhone}
                  placeholder="Ingrese su n° de teléfono ..."
                />
              </Column>

              <Column className={'col-md-6'} formGroup={true}>
                <Input
                  label={'N° de Celular:'}
                  ref={this.refCelular}
                  value={this.state.celular}
                  onChange={(event) =>
                    this.setState({ celular: event.target.value })
                  }
                  onKeyDown={keyNumberPhone}
                  placeholder="Ingrese su n° de celular ..."
                />
              </Column>
            </Row>

            <Row>
              <Column className={'col-md-6'} formGroup={true}>
                <Input
                  label={'Correo Electrónico:'}
                  ref={this.refEmail}
                  value={this.state.email}
                  onChange={(event) =>
                    this.setState({ email: event.target.value })
                  }
                  placeholder="Ingrese su correo electrónico ..."
                />
              </Column>

              <Column formGroup={true}>
                <Input
                  label="Código Anexo:"
                  value={this.state.codigoAnexo}
                  onChange={(event) =>
                    this.setState({ codigoAnexo: event.target.value })
                  }
                  placeholder="Ingrese su código anexo ..."
                />
              </Column>
            </Row>

            <Row>
              <Column formGroup={true}>
                <Input
                  label={
                    <label>
                      Dirección:{' '}
                      <i className="fa fa-asterisk text-danger small"></i>
                    </label>
                  }
                  ref={this.refDireccion}
                  value={this.state.direcion}
                  onChange={(event) =>
                    this.setState({ direcion: event.target.value })
                  }
                  placeholder="Ingrese su dirección ..."
                />
              </Column>
            </Row>

            <Row>
              <Column formGroup={true}>
                <SearchInput
                  ref={this.refUbigeo}
                  label={
                    <label>
                      Ubigeo:{' '}
                      <i className="fa fa-asterisk text-danger small"></i>
                    </label>
                  }
                  placeholder="Filtrar productos..."
                  refValue={this.refValueUbigeo}
                  data={this.state.ubigeos}
                  handleClearInput={this.handleClearInputaUbigeo}
                  handleFilter={this.handleFilterUbigeo}
                  handleSelectItem={this.handleSelectItemUbigeo}
                  renderItem={(value) => (
                    <>
                      {value.departamento} - {value.provincia} -{' '}
                      {value.distrito} ({value.ubigeo})
                    </>
                  )}
                />
              </Column>
            </Row>

            <Row>
              <Column formGroup={true}>
                <TextArea
                  label={
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-sm">Url de Google Maps</span>
                      <a
                        href="https://embed-googlemap.com/"
                        target="blank"
                        className="text-sm underline text-blue-500 hover:text-primary hover:underline"
                      >
                        <span className="mr-1">Puedes obtenerla en esta web</span>
                        <i className="fa fa-asterisk text-danger small" />
                      </a>

                    </div>
                  }
                  value={this.state.googleMaps}
                  onChange={(event) =>
                    this.setState({ googleMaps: event.target.value })
                  }
                  placeholder="https://maps.google.com/maps?width=600&amp;height=400&amp;hl=en&amp;q=Alisios 221-197, Lima 15034..."
                  name="googleMaps"
                  rows={6}
                />
              </Column>
            </Row>

            <Row>
              <Column formGroup={true}>
                <TextArea
                  label={<label>Horario de Atención:</label>}
                  value={this.state.horarioAtencion}
                  onChange={(event) =>
                    this.setState({ horarioAtencion: event.target.value })
                  }
                  placeholder="Ingrese su horario de atención ..."
                  rows={4}
                ></TextArea>
              </Column>
            </Row>

            <Row>
              <Column className={'col-md-6 col-12'} formGroup={true}>
                <Switches
                  label={
                    <label>
                      Principal:{' '}
                      <i className="fa fa-asterisk text-danger small"></i>
                    </label>
                  }
                  id={'stPrincipal'}
                  checked={this.state.principal}
                  onChange={(value) =>
                    this.setState({ principal: value.target.checked })
                  }
                >
                  {this.state.principal ? 'Si' : 'No'}
                </Switches>
              </Column>

              <Column className={'col-md-6 col-12'} formGroup={true}>
                <Switches
                  label={
                    <label>
                      Estado:{' '}
                      <i className="fa fa-asterisk text-danger small"></i>
                    </label>
                  }
                  id={'stEstado'}
                  checked={this.state.estado}
                  onChange={(value) =>
                    this.setState({ estado: value.target.checked })
                  }
                >
                  {this.state.estado ? 'Habilitado' : 'Inactivo'}
                </Switches>
              </Column>
            </Row>
          </Column>

          <Column className="col-lg-4 col-md-6 col-12" formGroup={true}>
            <Row>
              <Column formGroup={true}>
                <ImageUpload
                  className="w-full flex flex-col items-center text-center gap-2"
                  label="Imagen de portada"
                  subtitle="La imagen no debe superar los 1MB(Megabytes) y debe tener un tamaño de 1024 x 629 píxeles"
                  imageUrl={this.state.imagen.url}
                  defaultImage={images.noImage}
                  alt="Icono de la categoría"
                  inputId="fileImagen"
                  accept="image/png, image/jpeg, image/jpg, image/gif, image/webp"
                  onChange={this.handleFileImage}
                  onClear={this.handleClearImage}
                />
              </Column>
            </Row>
          </Column>
        </Row>

        <div className="flex gap-3">
          <Button className="btn-warning" onClick={this.handleGuardar}>
            <i className="fa fa-save"></i> Guardar
          </Button>{' '}
          <Button
            className="btn-outline-danger"
            onClick={() => this.props.history.goBack()}
          >
            <i className="fa fa-close"></i> Cerrar
          </Button>
        </div>
      </ContainerWrapper>
    );
  }
}

SucursalEditar.propTypes = {
  token: PropTypes.shape({
    userToken: PropTypes.shape({
      idUsuario: PropTypes.string.isRequired,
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

const ConnectedSucursalEditar = connect(
  mapStateToProps,
  mapDispatchToProps,
)(SucursalEditar);

export default ConnectedSucursalEditar;
