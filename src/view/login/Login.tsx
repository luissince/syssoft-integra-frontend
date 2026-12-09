
import { useState, useRef, useEffect } from 'react';
import { Redirect } from 'react-router-dom';
import { connect } from 'react-redux';
import { loginApi } from '../../network/rest/principal.network';
import Title from './component/Title';
import Form from './component/Form';
import { signIn } from '../../redux/principalSlice';
import PropTypes from 'prop-types';
import { isEmpty } from '../../helper/utils.helper';

/**
 * Componente que representa una funcionalidad específica.
 */
const Login = (props) => {

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [lookPassword, setLookPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const usernameRef = useRef(null);
  const passwordRef = useRef(null);

  /*
  |--------------------------------------------------------------------------
  | Método de ciclo de vida
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (usernameRef.current !== null) {
      usernameRef.current.focus();
    }

    window.addEventListener('focus', eventFocused);

    return () => {
      window.removeEventListener('focus', eventFocused);
    };
  }, []);

  /*
  |--------------------------------------------------------------------------
  | Métodos de acción
  |--------------------------------------------------------------------------
  */

  const eventFocused = () => {
    const userToken = window.localStorage.getItem('login');

    if (userToken === null) {
      return;
    }

    const projectToken = window.localStorage.getItem('project');

    if (projectToken !== null) {
      props.signIn({
        token: JSON.parse(userToken),
        project: JSON.parse(projectToken),
      });
    } else {
      props.signIn({
        token: JSON.parse(userToken),
        project: null,
      });
    }
  };

  /*
  |--------------------------------------------------------------------------
  | Método de eventos
  |--------------------------------------------------------------------------
  */

  const handleSendForm = async (event) => {
    event.preventDefault();

    if (loading) return;

    if (isEmpty(username)) {
      usernameRef.current.focus();
      setMessage('Ingrese su usuario para iniciar sesión.');
      return;
    }

    if (isEmpty(password)) {
      passwordRef.current.focus();
      setMessage('Ingrese su contraseña para iniciar sesión.');
      return;
    }

    (document.activeElement as HTMLElement)?.blur();

    setLoading(true);

    const body = {
      username,
      password,
    };

    const { success, data, message } = await loginApi(body);

    if (!success) {
      setLoading(false);
      setMessage(message);

      usernameRef.current.focus();
      return;
    }

    window.localStorage.setItem('login', JSON.stringify(data));

    props.signIn({
      token: data,
      project: null,
    });
  };

  const handleChangeUsername = (event) => {
    if (event.target.value.length > 0) {
      setUsername(event.target.value);
      setMessage('');
    } else {
      setUsername(event.target.value);
      setMessage('Ingrese su usuario para iniciar sesión.');
    }
  };

  const handleChangePassword = (event) => {
    if (event.target.value.length > 0) {
      setPassword(event.target.value);
      setMessage('');
    } else {
      setPassword(event.target.value);
      setMessage('Ingrese su contraseña para iniciar sesión.');
    }
  };

  const handleViewPassword = () => {
    setLookPassword((previous) => !previous);

    const input = passwordRef.current;

    if (input) {
      input.focus();

      const length = input.value.length;
      input.setSelectionRange(length, length);
    }
  };

  /*
  |--------------------------------------------------------------------------
  | Método de renderización
  |--------------------------------------------------------------------------
  */

  if (props.token.userToken != null) {
    return <Redirect to="/principal" />;
  }

  return (
    <div className="h-full bg-accent">
      <div className="container h-full">
        <div className="h-full flex justify-center items-center py-4">
          <Title />

          <Form
            loading={loading}
            message={message}
            username={username}
            usernameRef={usernameRef}
            handleChangeUsername={handleChangeUsername}
            password={password}
            passwordRef={passwordRef}
            handleChangePassword={handleChangePassword}
            lookPassword={lookPassword}
            handleViewPassword={handleViewPassword}
            handleSendForm={handleSendForm}
          />
        </div>
      </div>
    </div>
  );
};

Login.propTypes = {
  signIn: PropTypes.func,
  token: PropTypes.shape({
    userToken: PropTypes.object,
  }),
};

const mapStateToProps = (state) => {
  return {
    token: state.principal,
  };
};

const mapDispatchToProps = { signIn };

const ConnectedLogin = connect(mapStateToProps, mapDispatchToProps)(Login);

export default ConnectedLogin;
