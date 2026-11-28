/**
 * Botanik — Cliente HTTP de la API REST.
 *
 * Todas las llamadas al backend pasan por aca. Usa fetch, sin librerias.
 *
 * GESTION DEL TOKEN
 *   El token de acceso (JWT) se guarda solo en memoria, en la variable
 *   tokenAcceso de este modulo. No va a localStorage ni a sessionStorage: si un
 *   script malicioso llegara a correr en la pagina (XSS), no tendria de donde
 *   leerlo. El costo es que se pierde al recargar; por eso existe la cookie de
 *   renovacion, httpOnly, que el navegador guarda y JavaScript no puede leer.
 *
 * RENOVACION AUTOMATICA
 *   Si una llamada responde 401 y habia token, es porque vencio: se pide uno
 *   nuevo a /auth/renovar y se repite la llamada una sola vez. Si varias
 *   llamadas fallan juntas, todas esperan la misma renovacion (renovacionEnCurso)
 *   en vez de pedir una cada una.
 *
 * Es un objeto (api.get, api.post...) para que las pruebas puedan
 * reemplazar sus metodos con spyOn.
 */

const ENTORNO = import.meta.env || {};
export const BASE = (ENTORNO.VITE_API_URL || "") + "/api/v1";

/** Error de la API con lo que el frontend necesita para mostrarlo. */
export class ErrorApi extends Error {
  constructor(estado, mensaje, errores) {
    super(mensaje);
    this.name = "ErrorApi";
    this.estado = estado;
    this.mensaje = mensaje;
    this.errores = errores || {};
  }
}

let tokenAcceso = null;
let renovacionEnCurso = null;
let motivoRenovacion = "";
let oyentes = { alCambiarSesion: () => {}, alExpirar: () => {} };

async function leerCuerpo(respuesta) {
  if (respuesta.status === 204) {
    return null;
  }
  const texto = await respuesta.text();
  if (!texto) {
    return null;
  }
  try {
    return JSON.parse(texto);
  } catch (error) {
    return null;
  }
}

async function solicitar(metodo, ruta, cuerpo, reintentar = true) {
  const cabeceras = { Accept: "application/json" };

  if (cuerpo !== undefined) {
    cabeceras["Content-Type"] = "application/json";
  }
  if (tokenAcceso) {
    cabeceras.Authorization = "Bearer " + tokenAcceso;
  }

  let respuesta;
  try {
    respuesta = await fetch(BASE + ruta, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      // Necesario para que viaje la cookie de renovacion si la API esta en otro origen.
      credentials: "include"
    });
  } catch (error) {
    throw new ErrorApi(0, "No se pudo conectar con el servidor. Revisa que la API este encendida.");
  }

  // Token vencido: se renueva y se repite la llamada una vez.
  if (respuesta.status === 401 && reintentar && tokenAcceso && !ruta.startsWith("/auth/")) {
    const sesion = await api.renovarSesion();

    if (sesion) {
      return solicitar(metodo, ruta, cuerpo, false);
    }
    oyentes.alExpirar();
  }

  const datos = await leerCuerpo(respuesta);

  if (!respuesta.ok) {
    const mensaje = datos && datos.mensaje ? datos.mensaje : "Error " + respuesta.status + " al comunicarse con el servidor.";
    throw new ErrorApi(respuesta.status, mensaje, datos && datos.errores);
  }

  return datos;
}

function fijarSesion(sesion) {
  tokenAcceso = sesion ? sesion.tokenAcceso : null;
  oyentes.alCambiarSesion(sesion);
  return sesion;
}

export const api = {
  get: (ruta) => solicitar("GET", ruta),
  post: (ruta, cuerpo) => solicitar("POST", ruta, cuerpo === undefined ? {} : cuerpo),
  put: (ruta, cuerpo) => solicitar("PUT", ruta, cuerpo),
  patch: (ruta, cuerpo) => solicitar("PATCH", ruta, cuerpo),
  eliminar: (ruta) => solicitar("DELETE", ruta),

  /** SesionContext se suscribe para enterarse de logins, renovaciones y cierres. */
  configurar(nuevos) {
    oyentes = { ...oyentes, ...nuevos };
  },

  tieneToken() {
    return tokenAcceso !== null;
  },

  async iniciarSesion(correo, contrasena) {
    return fijarSesion(await solicitar("POST", "/auth/login", { correo, contrasena }, false));
  },

  async registrar(datos) {
    return fijarSesion(await solicitar("POST", "/auth/registro", datos, false));
  },

  /**
   * Pide un token nuevo con la cookie de renovacion. Devuelve la sesion o null
   * si no hay sesion valida. Nunca lanza: quien llama decide que hacer.
   */
  renovarSesion() {
    if (!renovacionEnCurso) {
      renovacionEnCurso = solicitar("POST", "/auth/renovar", {}, false)
        .then(fijarSesion)
        .catch((error) => {
          tokenAcceso = null;
          motivoRenovacion = error.mensaje || "";
          return null;
        })
        .finally(() => {
          renovacionEnCurso = null;
        });
    }
    return renovacionEnCurso;
  },

  /** Al cargar la pagina: si la cookie sigue vigente, se recupera la sesion. */
  async restaurarSesion() {
    const sesion = await api.renovarSesion();
    if (sesion) {
      return sesion;
    }
    // Otra pestana roto la cookie en el mismo instante: el navegador ya tiene la
    // nueva, asi que basta un reintento corto.
    if (motivoRenovacion.includes("otra pestana")) {
      await new Promise((resolver) => setTimeout(resolver, 400));
      return api.renovarSesion();
    }
    return null;
  },

  /** Otra pestana cerro la sesion: la cookie ya se revoco, solo se descarta el token. */
  olvidarToken() {
    tokenAcceso = null;
  },

  async cerrarSesion() {
    try {
      await solicitar("POST", "/auth/logout", {}, false);
    } catch (error) {
      // Aunque el servidor no responda, la sesion local se cierra igual.
    }
    tokenAcceso = null;
  }
};
