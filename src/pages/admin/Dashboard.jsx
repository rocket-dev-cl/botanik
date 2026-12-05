/**
 * Botanik — Panel principal del administrador (Figura 9).
 */

import { Link } from "react-router-dom";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip
} from "recharts";
import { db } from "../../services/db.js";
import { formatearPrecio } from "../../services/formato.js";
import { useCarga } from "../../services/useCarga.js";
import { useSesion } from "../../context/SesionContext.jsx";
import EstadoCarga from "../../components/EstadoCarga.jsx";
import { enStockCritico, nombreCategoria } from "./utilidades.js";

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

const COLORES = ["#2d6a4f", "#52b788", "#95d5b2", "#ffc107", "#dc3545"];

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

  // Datos para gráfico de stock por categoría
  const stockPorCategoria = Object.entries(
    productos.reduce((acc, prod) => {
      const cat = prod.categoria || "sin-categoria";
      acc[cat] = (acc[cat] || 0) + Number(prod.stock);
      return acc;
    }, {})
  ).map(([id, stock]) => ({
    categoria: nombreCategoria(id),
    stock
  }));

  // Datos para gráfico circular de órdenes
  const ordenesPorEstado = db
    .getEstadosOrden()
    .map((estado) => ({
      nombre: estado.nombre,
      valor: ordenes.filter((o) => o.estado === estado.id).length
    }))
    .filter((item) => item.valor > 0);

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

        {/* Vista rápida en gráficos */}
        <section className="mt-4" aria-label="Resumen grafico">
          <div className="row g-3">
            <div className="col-12 col-lg-7">
              <div className="bt-tarjeta-indicador h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h2 className="h6 mb-0">Inventario por categoria (unidades)</h2>
                  <Link className="small" to="/admin/productos">Ver catalogo</Link>
                </div>
                <div style={{ width: "100%", height: 210 }}>
                  <ResponsiveContainer>
                    <BarChart data={stockPorCategoria} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                      <XAxis dataKey="categoria" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(val) => [`${val} unidades`, "Stock"]} />
                      <Bar dataKey="stock" fill="#2d6a4f" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="col-12 col-lg-5">
              <div className="bt-tarjeta-indicador h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h2 className="h6 mb-0">Estado de ordenes</h2>
                  <Link className="small" to="/admin/reportes">Ver reportes</Link>
                </div>
                {ordenesPorEstado.length === 0 ? (
                  <p className="text-body-secondary small my-auto">Aun no hay ordenes registradas.</p>
                ) : (
                  <div style={{ width: "100%", height: 210 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={ordenesPorEstado}
                          dataKey="valor"
                          nameKey="nombre"
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={75}
                          paddingAngle={3}
                        >
                          {ordenesPorEstado.map((_, idx) => (
                            <Cell key={idx} fill={COLORES[idx % COLORES.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val, name) => [`${val} ordenes`, name]} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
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