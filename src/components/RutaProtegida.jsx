/**
 * Botanik — Control de acceso a una ruta.
 *
 * Envuelve una pagina y decide si se muestra segun el permiso que exige
 * (ver services/permisos.js):
 *   - Sin sesion: manda al login y recuerda la ruta para volver despues.
 *   - Con sesion pero sin permiso: manda a la pantalla inicial que le
 *     corresponde (el vendedor al historial de ordenes, el cliente a la tienda).
 *
 * Esconder la opcion del menu no basta: la URL se puede escribir a mano. Por
 * eso cada ruta del administrador pasa por aca.
 */

import { Navigate, useLocation } from "react-router-dom";
import { useSesion } from "../context/SesionContext.jsx";
import { destinoSegunPerfil } from "../services/permisos.js";

export default function RutaProtegida({ permiso, children }) {
  const { usuario, puede } = useSesion();
  const location = useLocation();

  if (usuario === null) {
    return <Navigate to="/login" replace state={{ destino: location.pathname }} />;
  }

  if (!puede(permiso)) {
    return <Navigate to={destinoSegunPerfil(usuario)} replace />;
  }

  return children;
}
