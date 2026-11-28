/**
 * Botanik — Inicio de sesion.
 *
 * Formulario controlado: cada campo vive en el estado del componente y React
 * vuelve a pintar el input con ese valor. Los errores tambien son estado y solo
 * se muestran cuando existen.
 *
 * Primero se validan formato y largo en el navegador (respuesta inmediata, sin
 * viajar al servidor). Si pasan, las credenciales se verifican en la API, que
 * compara la contrasena contra el hash BCrypt y devuelve el JWT.
 */

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import CampoTexto from "../../components/CampoTexto.jsx";
import { Validaciones, validarFormulario } from "../../services/validaciones.js";
import { destinoSegunPerfil } from "../../services/permisos.js";
import { useSesion } from "../../context/SesionContext.jsx";
import { useNotificacion } from "../../context/NotificacionContext.jsx";

const REGLAS = {
  correo: Validaciones.correo,
  contrasena: Validaciones.contrasena
};

export default function Login() {
  const [valores, setValores] = useState({ correo: "", contrasena: "" });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [enviando, setEnviando] = useState(false);
  const { iniciarSesion } = useSesion();
  const { notificar } = useNotificacion();
  const navegar = useNavigate();
  const ubicacion = useLocation();

  function cambiar(campo, valor) {
    setValores({ ...valores, [campo]: valor });
  }

  async function enviar(evento) {
    evento.preventDefault();
    const encontrados = validarFormulario(valores, REGLAS);
    setErrorGeneral("");

    if (Object.keys(encontrados).length > 0) {
      setErrores(encontrados);
      return;
    }

    setErrores({});
    setEnviando(true);

    try {
      const usuario = await iniciarSesion(valores.correo.trim().toLowerCase(), valores.contrasena);
      notificar("Bienvenido de vuelta, " + usuario.nombre + ".", "exito");

      // Si llego desde una pagina protegida o desde el checkout, vuelve ahi.
      const pedido = ubicacion.state && ubicacion.state.destino;
      navegar(pedido || destinoSegunPerfil(usuario));
    } catch (error) {
      // El servidor responde lo mismo si el correo no existe o la contrasena es incorrecta.
      setErrorGeneral(error.mensaje || "No se pudo iniciar sesion.");
      setEnviando(false);
    }
  }

  return (
    <div className="container py-4 py-lg-5">
      <div className="row justify-content-center">
        <div className="col-12 col-md-8 col-lg-5">
          <section className="text-center bt-marca-form">
            <img src="/img/ui/logo.svg" alt="Botanik" />
            <h1 className="h3 mt-3">Iniciar sesion</h1>
          </section>

          <section className="mt-4">
            <form className="bt-tarjeta-form" onSubmit={enviar} noValidate>
              <CampoTexto id="correo" label="Correo electronico" type="email" obligatorio maxLength="100" autoComplete="email" value={valores.correo} onChange={cambiar} error={errores.correo} />
              <CampoTexto id="contrasena" label="Contrasena" type="password" obligatorio maxLength="10" autoComplete="current-password" ayuda="Entre 4 y 10 caracteres." value={valores.contrasena} onChange={cambiar} error={errores.contrasena} />

              {errorGeneral && <div className="alert alert-danger py-2" role="alert">{errorGeneral}</div>}

              <button className="btn btn-primary btn-lg w-100" type="submit" disabled={enviando}>
                {enviando ? "Entrando..." : "Entrar"}
              </button>

              <p className="text-center mt-3 mb-0">
                No tienes cuenta? <Link to="/registro">Registrate</Link>
              </p>
            </form>
          </section>

          <section className="mt-4">
            <div className="alert alert-warning mb-0">
              <h2 className="h6">Cuentas de prueba</h2>
              <p className="small mb-2">Todas usan la contrasena <code>botanik123</code>.</p>
              <ul className="small mb-0 ps-3">
                <li>Administrador: <code>camila.rojas@profesor.duoc.cl</code></li>
                <li>Vendedor: <code>v.cortes@duoc.cl</code></li>
                <li>Cliente: <code>josefa.navarro@gmail.com</code></li>
              </ul>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
