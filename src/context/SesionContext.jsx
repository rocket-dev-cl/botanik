/**
 * Botanik — Sesion del usuario (autenticacion con JWT).
 *
 * COMO SE MANTIENE LA SESION
 *   - Al iniciar sesion la API entrega un token de acceso (JWT, 15 minutos),
 *     que services/api.js guarda solo en memoria, y deja una cookie httpOnly
 *     de renovacion (7 dias) que JavaScript no puede leer.
 *   - Al recargar la pagina la memoria se pierde. Antes de dibujar nada, este
 *     proveedor llama a /auth/renovar: si la cookie sigue vigente, el servidor
 *     entrega un token nuevo y los datos del usuario. La sesion sobrevive a la
 *     recarga sin guardar el token en localStorage.
 *   - Un minuto antes de que venza el token se renueva solo. Si igual vence
 *     (equipo suspendido), api.js lo renueva al recibir el primer 401.
 *   - Si la renovacion falla, la sesion se cierra y se avisa al usuario.
 *   - Al cerrar sesion en una pestana, las demas se enteran por el evento
 *     "storage" y cierran la suya.
 *
 * En el navegador solo se guardan dos marcas sin datos: "hay una sesion
 * abierta" (para no consultar /auth/renovar en cada visita anonima) y "se
 * cerro la sesion" (para avisar a las otras pestanas).
 */

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api } from "../services/api.js";
import { Almacen, CLAVES } from "../services/db.js";
import { puede } from "../services/permisos.js";
import { useNotificacion } from "./NotificacionContext.jsx";

export const SesionContext = createContext(null);

const MARGEN_RENOVACION = 60;

export function SesionProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [verificando, setVerificando] = useState(true);
  const { notificar } = useNotificacion();
  const temporizador = useRef(null);
  // notificar cambia en cada render del proveedor de avisos; se lee por referencia
  // para que el efecto de abajo corra una sola vez y no vuelva a verificar la sesion.
  const avisar = useRef(notificar);
  avisar.current = notificar;

  const programarRenovacion = useCallback((segundos) => {
    clearTimeout(temporizador.current);
    const espera = Math.max(10, segundos - MARGEN_RENOVACION) * 1000;
    temporizador.current = setTimeout(async () => {
      const sesion = await api.renovarSesion();
      if (!sesion) {
        setUsuario(null);
        avisar.current("Tu sesion expiro. Inicia sesion nuevamente.", "aviso");
      }
    }, espera);
  }, []);

  useEffect(() => {
    api.configurar({
      alCambiarSesion(sesion) {
        setUsuario(sesion ? sesion.usuario : null);
        if (sesion) {
          Almacen.escribir(CLAVES.haySesion, true);
          programarRenovacion(sesion.expiraEnSegundos);
        } else {
          clearTimeout(temporizador.current);
        }
      },
      alExpirar() {
        clearTimeout(temporizador.current);
        Almacen.borrar(CLAVES.haySesion);
        setUsuario(null);
        avisar.current("Tu sesion expiro. Inicia sesion nuevamente.", "aviso");
      }
    });

    // Recuperar la sesion al cargar la pagina, solo si la hubo.
    let vigente = true;
    const restaurar = Almacen.leer(CLAVES.haySesion, false) ? api.restaurarSesion() : Promise.resolve(null);
    restaurar.then((sesion) => {
      if (!sesion) {
        Almacen.borrar(CLAVES.haySesion);
      }
    }).finally(() => {
      if (vigente) {
        setVerificando(false);
      }
    });

    // Cierre de sesion hecho en otra pestana.
    function alCambiarAlmacen(evento) {
      if (evento.key === CLAVES.cierreSesion) {
        api.olvidarToken();
        clearTimeout(temporizador.current);
        setUsuario(null);
      }
    }
    window.addEventListener("storage", alCambiarAlmacen);

    return () => {
      vigente = false;
      clearTimeout(temporizador.current);
      window.removeEventListener("storage", alCambiarAlmacen);
    };
  }, [programarRenovacion]);

  /** Lanza ErrorApi si las credenciales no son validas. */
  async function iniciarSesion(correo, contrasena) {
    const sesion = await api.iniciarSesion(correo, contrasena);
    return sesion.usuario;
  }

  async function registrar(datos) {
    const sesion = await api.registrar(datos);
    return sesion.usuario;
  }

  async function cerrarSesion() {
    clearTimeout(temporizador.current);
    await api.cerrarSesion();
    Almacen.borrar(CLAVES.haySesion);
    setUsuario(null);
    try {
      localStorage.setItem(CLAVES.cierreSesion, String(Date.now()));
    } catch (error) {
      // Sin almacenamiento solo se cierra esta pestana.
    }
  }

  /** Tras editar el perfil, la cabecera y el menu muestran el nombre nuevo. */
  function actualizarDatos(datos) {
    setUsuario(datos);
  }

  const valor = {
    usuario,
    iniciarSesion,
    registrar,
    cerrarSesion,
    actualizarDatos,
    puede: (permiso) => puede(usuario, permiso),
    esAdministrador: usuario !== null && usuario.tipo === "administrador",
    puedeEntrarAdmin: puede(usuario, "admin.entrar")
  };

  return (
    <SesionContext.Provider value={valor}>
      {verificando ? (
        <div className="bt-cargando bt-cargando-pagina" role="status">
          <span className="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
          Verificando la sesion...
        </div>
      ) : children}
    </SesionContext.Provider>
  );
}

export function useSesion() {
  return useContext(SesionContext);
}
