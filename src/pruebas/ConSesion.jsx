/**
 * Apoyo para las pruebas: entrega una sesion fija a los componentes sin pasar
 * por la API. Se usa el mismo SesionContext y la misma funcion puede() que en
 * la aplicacion real, asi las reglas de permisos que se prueban son las de
 * verdad.
 */

import { SesionContext } from "../context/SesionContext.jsx";
import { puede } from "../services/permisos.js";

export const USUARIOS_PRUEBA = {
  administrador: { run: "123456785", nombre: "Camila", apellidos: "Rojas", correo: "camila.rojas@profesor.duoc.cl", tipo: "administrador" },
  vendedor: { run: "201234565", nombre: "Valentina", apellidos: "Cortes", correo: "v.cortes@duoc.cl", tipo: "vendedor" },
  cliente: { run: "176543213", nombre: "Josefa", apellidos: "Navarro", correo: "josefa.navarro@gmail.com", tipo: "cliente" }
};

export default function ConSesion({ usuario = null, children }) {
  const valor = {
    usuario,
    iniciarSesion: () => Promise.resolve(usuario),
    registrar: () => Promise.resolve(usuario),
    cerrarSesion: () => Promise.resolve(),
    actualizarDatos: () => {},
    puede: (permiso) => puede(usuario, permiso),
    esAdministrador: usuario !== null && usuario.tipo === "administrador",
    puedeEntrarAdmin: puede(usuario, "admin.entrar")
  };

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}
