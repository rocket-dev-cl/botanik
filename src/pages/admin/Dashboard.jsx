/**
 * Botanik — Panel principal del administrador (Figura 9).
 *
 * Tres indicadores y accesos directos a cada seccion. Los productos salen del
 * catalogo ya cargado; ordenes y usuarios se piden a la API al abrir el panel,
 * las dos solicitudes en paralelo. Los accesos se filtran por permiso, igual
 * que el menu lateral.
 */

import { Link } from "react-router-dom";
import { db } from "../../services/db.js";
import { formatearPrecio } from "../../services/formato.js";
import { useCarga } from "../../services/useCarga.js";
import { useSesion } from "../../context/SesionContext.jsx";
import EstadoCarga from "../../components/EstadoCarga.jsx";
import { enStockCritico } from "./utilidades.js";

const ACCESOS = [
  { ruta: "/admin/ordenes", titulo: "Ordenes", texto: "Gestion y seguimiento de las ordenes de compra.", permiso: "ordenes.ver" },
  { ruta: "/admin/productos", titulo: "Productos", texto: "Inventario y detalle de los productos del catalogo.", permiso: "productos.ver" },
  { ruta: "/admin/productos-criticos", titulo: "Productos criticos", texto: "Productos que llegaron a su stock critico.", permiso: "productos.gestionar" },
  { ruta: "/admin/categorias", titulo: "Categorias", texto: "Organizar los productos en categorias.", permiso: "categorias.gestionar" },
  { ruta: "/admin/usuarios", titulo: "Usuarios", texto: "Cuentas de usuario y su perfil de acceso.", permiso: "usuarios.gestionar" },
  { ruta: "/admin/reportes", titulo: "Reportes", texto: "Resumen de ventas por estado, categoria y producto.", permiso: "reportes.ver" },
  { ruta: "/admin/perfil", titulo: "Perfil", texto: "Tus datos personales y de contacto.", permiso: "perfil.editar" },
  { ruta: "/", titulo: "Tienda", texto: "Ver la tienda tal como la ve un cliente.", permiso: "admin.entrar" }
];

export default function Dashboard() {
  const { usuario, puede } = useSesion();
  const carga = useCarga(() => Promise.all([db.listarOrdenes(), db.listarUsuarios()]), []);

  const [ordenes, usuarios] = carga.datos || [[], []];
  const productos = db.getProductos();
  const criticos = productos.filter(enStockCritico);

  const totalVendido = ordenes
    .filter((orden) => orden.estado !== "cancelada")
    .reduce((suma, orden) => suma + orden.total, 0);
  const stockTotal = productos.reduce((suma, producto) => suma + Number(producto.stock), 0);

  return (
    <>
      <div className="bt-admin-encabezado">
        <div>
          <h1>Hola, {usuario.nombre}</h1>
          <p className="text-body-secondary mb-0">Resumen de las actividades de la tienda.</p>
        </div>
      </div>

      {criticos.length > 0 && (
        <div className="alert alert-warning" role="status">
          {criticos.length === 1 ? "1 producto alcanzo" : criticos.length + " productos alcanzaron"} su stock critico.
          <Link className="alert-link ms-1" to="/admin/productos-criticos">Revisar</Link>
        </div>
      )}

      <EstadoCarga cargando={carga.cargando} error={carga.error} onReintentar={carga.recargar} texto="Cargando indicadores...">
      <section aria-labelledby="tituloIndicadores">
        <h2 className="visually-hidden" id="tituloIndicadores">Indicadores</h2>
        <div className="row g-3">
          <div className="col-12 col-md-4">
            <div className="bt-tarjeta-indicador">
              <strong>{ordenes.length}</strong>
              <span>compras &middot; {formatearPrecio(totalVendido)} vendidos</span>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="bt-tarjeta-indicador">
              <strong>{productos.length}</strong>
              <span>productos &middot; {stockTotal} unidades en inventario</span>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="bt-tarjeta-indicador">
              <strong>{usuarios.length}</strong>
              <span>usuarios registrados</span>
            </div>
          </div>
        </div>
      </section>
      </EstadoCarga>

      <section className="mt-5" aria-labelledby="tituloAccesos">
        <h2 className="bt-titulo-seccion" id="tituloAccesos">Accesos</h2>
        <div className="row g-3 mt-1">
          {ACCESOS.filter((acceso) => puede(acceso.permiso)).map((acceso) => (
            <div className="col-12 col-sm-6 col-xl-3" key={acceso.ruta}>
              <article className="bt-tarjeta-indicador h-100">
                <h3 className="h6">{acceso.titulo}</h3>
                <p className="text-body-secondary small">{acceso.texto}</p>
                <Link className="btn btn-primary btn-sm" to={acceso.ruta}>Ir a {acceso.titulo.toLowerCase()}</Link>
              </article>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
