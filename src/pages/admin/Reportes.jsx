/**
 * Botanik — Reportes de ventas con analítica visual.
 *
 * Se piden las ordenes a la API y todo se calcula en el navegador a partir de
 * ellas. Las canceladas no cuentan como venta.
 */

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";
import { db } from "../../services/db.js";
import { formatearPrecio } from "../../services/formato.js";
import { useCarga } from "../../services/useCarga.js";
import EstadoCarga from "../../components/EstadoCarga.jsx";
import { nombreCategoria } from "./utilidades.js";

const COLORES_ESTADOS = ["#198754", "#0d6efd", "#ffc107", "#6f42c1", "#dc3545", "#6c757d"];
const COLOR_PRINCIPAL = "#2d6a4f";
const COLOR_SECUNDARIO = "#52b788";

/* Suma un monto bajo una clave: { plantas: 50000, maceteros: 12000 } */
function acumular(mapa, clave, cantidad, monto) {
  const actual = mapa[clave] || { cantidad: 0, monto: 0 };
  mapa[clave] = { cantidad: actual.cantidad + cantidad, monto: actual.monto + monto };
  return mapa;
}

export default function Reportes() {
  const carga = useCarga(() => db.listarOrdenes(), []);
  const ordenes = carga.datos || [];
  const validas = ordenes.filter((orden) => orden.estado !== "cancelada");
  const productos = db.getProductos();

  const porEstado = db.getEstadosOrden().map((estado) => {
    const delEstado = ordenes.filter((orden) => orden.estado === estado.id);
    return {
      nombre: estado.nombre,
      cantidad: delEstado.length,
      monto: delEstado.reduce((suma, orden) => suma + orden.total, 0)
    };
  });

  // Datos filtrados para el gráfico circular (solo estados con al menos 1 orden)
  const datosGraficoEstados = porEstado.filter((item) => item.cantidad > 0);

  const lineas = validas.flatMap((orden) => orden.lineas);

  const porCategoria = lineas.reduce((mapa, linea) => {
    const producto = productos.find((item) => item.codigo === linea.codigo);
    const categoria = producto ? producto.categoria : "sin-categoria";
    return acumular(mapa, categoria, linea.cantidad, linea.precio * linea.cantidad);
  }, {});

  const datosGraficoCategorias = Object.entries(porCategoria).map(([id, fila]) => ({
    categoria: nombreCategoria(id),
    monto: fila.monto,
    unidades: fila.cantidad
  }));

  const porProducto = lineas.reduce(
    (mapa, linea) =>
      acumular(mapa, linea.codigo + " · " + linea.nombre, linea.cantidad, linea.precio * linea.cantidad),
    {}
  );

  const top = Object.entries(porProducto)
    .sort((a, b) => b[1].cantidad - a[1].cantidad)
    .slice(0, 5);

  const datosGraficoTop = top.map(([etiqueta, fila]) => {
    // Acortar nombre si es muy largo para el eje del gráfico
    const nombreCorto = etiqueta.split(" · ")[1] || etiqueta;
    return {
      nombre: nombreCorto.length > 22 ? nombreCorto.slice(0, 22) + "…" : nombreCorto,
      nombreCompleto: etiqueta,
      unidades: fila.cantidad,
      monto: fila.monto
    };
  });

  const totalVendido = validas.reduce((suma, orden) => suma + orden.total, 0);
  const totalDescuentos = validas.reduce((suma, orden) => suma + orden.descuento, 0);

  return (
    <>
      <div className="bt-admin-encabezado">
        <div>
          <h1>Reportes</h1>
          <p className="text-body-secondary mb-0">Resumen de ventas calculado desde las ordenes registradas.</p>
        </div>
      </div>

      <EstadoCarga cargando={carga.cargando} error={carga.error} onReintentar={carga.recargar} texto="Calculando reportes...">
        {/* Tarjetas KPI */}
        <div className="row g-3 mb-4">
          <div className="col-12 col-md-4">
            <div className="bt-tarjeta-indicador">
              <strong>{formatearPrecio(totalVendido)}</strong>
              <span>vendido (sin canceladas)</span>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="bt-tarjeta-indicador">
              <strong>{validas.length}</strong>
              <span>ordenes validas</span>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="bt-tarjeta-indicador">
              <strong>{formatearPrecio(totalDescuentos)}</strong>
              <span>en descuentos por cupon</span>
            </div>
          </div>
        </div>

        {/* Sección de Gráficos */}
        <div className="row g-4 mb-5">
          {/* Gráfico Circular: Órdenes por estado */}
          <section className="col-12 col-xl-6">
            <div className="bt-tarjeta-indicador h-100">
              <h2 className="bt-titulo-seccion h5 mb-3">Distribucion de ordenes por estado</h2>
              {datosGraficoEstados.length === 0 ? (
                <p className="text-body-secondary small my-auto">Sin ordenes para graficar.</p>
              ) : (
                <div style={{ width: "100%", height: 280 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={datosGraficoEstados}
                        dataKey="cantidad"
                        nameKey="nombre"
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={95}
                        paddingAngle={3}
                        label={({ nombre, cantidad }) => `${nombre} (${cantidad})`}
                      >
                        {datosGraficoEstados.map((_, idx) => (
                          <Cell key={idx} fill={COLORES_ESTADOS[idx % COLORES_ESTADOS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(valor, nombre) => [`${valor} ordenes`, nombre]} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </section>

          {/* Gráfico de Barras: Ventas por categoría */}
          <section className="col-12 col-xl-6">
            <div className="bt-tarjeta-indicador h-100">
              <h2 className="bt-titulo-seccion h5 mb-3">Ingresos por categoria</h2>
              {datosGraficoCategorias.length === 0 ? (
                <p className="text-body-secondary small my-auto">Sin ventas registradas por categoria.</p>
              ) : (
                <div style={{ width: "100%", height: 280 }}>
                  <ResponsiveContainer>
                    <BarChart data={datosGraficoCategorias} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="categoria" />
                      <YAxis tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`} />
                      <Tooltip formatter={(valor) => [formatearPrecio(valor), "Monto vendido"]} />
                      <Bar dataKey="monto" fill={COLOR_PRINCIPAL} radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </section>

          {/* Gráfico de Barras Horizontales: Top 5 productos */}
          <section className="col-12">
            <div className="bt-tarjeta-indicador">
              <h2 className="bt-titulo-seccion h5 mb-3">Top 5 productos mas vendidos (unidades)</h2>
              {datosGraficoTop.length === 0 ? (
                <p className="text-body-secondary small">Aun no hay productos vendidos.</p>
              ) : (
                <div style={{ width: "100%", height: 260 }}>
                  <ResponsiveContainer>
                    <BarChart
                      data={datosGraficoTop}
                      layout="vertical"
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} />
                      <YAxis type="category" dataKey="nombre" width={170} />
                      <Tooltip
                        formatter={(valor, _, item) => [
                          `${valor} uds. (${formatearPrecio(item.payload.monto)})`,
                          item.payload.nombreCompleto
                        ]}
                      />
                      <Bar dataKey="unidades" fill={COLOR_SECUNDARIO} radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Tablas detalladas originales */}
        <div className="row g-4">
          <section className="col-12 col-xl-6">
            <h2 className="bt-titulo-seccion">Ordenes por estado</h2>
            <div className="bt-tabla-envoltorio">
              <table className="table bt-tabla">
                <thead>
                  <tr>
                    <th scope="col">Estado</th>
                    <th scope="col" className="bt-num">Ordenes</th>
                    <th scope="col" className="bt-num">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {porEstado.map((fila) => (
                    <tr key={fila.nombre}>
                      <td>{fila.nombre}</td>
                      <td className="bt-num">{fila.cantidad}</td>
                      <td className="bt-num">{formatearPrecio(fila.monto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="col-12 col-xl-6">
            <h2 className="bt-titulo-seccion">Ventas por categoria</h2>
            <div className="bt-tabla-envoltorio">
              <table className="table bt-tabla">
                <thead>
                  <tr>
                    <th scope="col">Categoria</th>
                    <th scope="col" className="bt-num">Unidades</th>
                    <th scope="col" className="bt-num">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(porCategoria).map(([id, fila]) => (
                    <tr key={id}>
                      <td>{nombreCategoria(id)}</td>
                      <td className="bt-num">{fila.cantidad}</td>
                      <td className="bt-num">{formatearPrecio(fila.monto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="col-12">
            <h2 className="bt-titulo-seccion">Los 5 productos mas vendidos</h2>
            <div className="bt-tabla-envoltorio">
              <table className="table bt-tabla">
                <thead>
                  <tr>
                    <th scope="col">Producto</th>
                    <th scope="col" className="bt-num">Unidades</th>
                    <th scope="col" className="bt-num">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {top.map(([nombre, fila]) => (
                    <tr key={nombre}>
                      <td>{nombre}</td>
                      <td className="bt-num">{fila.cantidad}</td>
                      <td className="bt-num">{formatearPrecio(fila.monto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </EstadoCarga>
    </>
  );
}