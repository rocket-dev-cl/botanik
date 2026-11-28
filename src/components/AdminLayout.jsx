/**
 * Botanik — Esqueleto del administrador.
 *
 * Menu lateral, contenido y pie. Cada opcion declara el permiso que exige y
 * solo se dibujan las que el perfil tiene (services/permisos.js). Igual que en
 * la entrega 1, la opcion ajena al rol no se deshabilita: no existe en el DOM.
 * El vendedor ve unicamente Ordenes y Productos, como pide el Anexo 1.
 */

import { NavLink, Outlet, Link, useNavigate } from "react-router-dom";
import { useSesion } from "../context/SesionContext.jsx";

const OPCIONES = [
  { ruta: "/admin", texto: "Dashboard", permiso: "dashboard.ver", exacta: true },
  { ruta: "/admin/ordenes", texto: "Ordenes", permiso: "ordenes.ver" },
  { ruta: "/admin/productos", texto: "Productos", permiso: "productos.ver" },
  { ruta: "/admin/productos-criticos", texto: "Productos criticos", permiso: "productos.gestionar" },
  { ruta: "/admin/categorias", texto: "Categorias", permiso: "categorias.gestionar" },
  { ruta: "/admin/usuarios", texto: "Usuarios", permiso: "usuarios.gestionar" },
  { ruta: "/admin/reportes", texto: "Reportes", permiso: "reportes.ver" },
  { ruta: "/admin/perfil", texto: "Perfil", permiso: "perfil.editar" }
];

const NOMBRES_PERFIL = {
  administrador: "Administrador",
  vendedor: "Vendedor"
};

export default function AdminLayout() {
  const { usuario, cerrarSesion, puede } = useSesion();
  const navegar = useNavigate();

  const opciones = OPCIONES.filter((opcion) => puede(opcion.permiso));
  const iniciales = (usuario.nombre.charAt(0) + usuario.apellidos.charAt(0)).toUpperCase();

  /* Primero se sale de la pagina actual y despues se cierra la sesion: al reves,
     la ruta protegida alcanzaria a mandar al login con un destino viejo. */
  async function salir() {
    navegar("/");
    await cerrarSesion();
  }

  return (
    <div className="bt-admin">
      <header className="bt-admin-lateral">
        <div className="bt-admin-marca">
          <img src="/img/ui/logo-blanco.svg" alt="Botanik" />
          <p>Administracion</p>
        </div>

        <nav aria-label="Menu del administrador">
          <ul className="bt-admin-menu">
            {opciones.map((opcion) => (
              <li key={opcion.ruta}>
                <NavLink to={opcion.ruta} end={opcion.exacta} className={({ isActive }) => (isActive ? "activo" : "")}>
                  {opcion.texto}
                </NavLink>
              </li>
            ))}
            <li><Link to="/">Ver la tienda</Link></li>
          </ul>
        </nav>

        <div className="bt-admin-usuario">
          <span className="bt-admin-avatar" aria-hidden="true">{iniciales}</span>
          <div>
            <strong>{usuario.nombre} {usuario.apellidos}</strong>
            <span>{NOMBRES_PERFIL[usuario.tipo]}</span>
            <button className="bt-admin-salir" type="button" onClick={salir}>Cerrar sesion</button>
          </div>
        </div>
      </header>

      <div className="bt-admin-columna">
        <main className="bt-admin-contenido" id="contenido">
          <Outlet />
        </main>
        <footer className="bt-admin-pie">
          Botanik &middot; Modulo de administracion &middot; {new Date().getFullYear()}
        </footer>
      </div>
    </div>
  );
}
