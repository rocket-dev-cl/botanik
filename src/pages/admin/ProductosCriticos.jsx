/**
 * Botanik — Productos en stock critico.
 * GET /api/v1/productos/criticos: el servidor filtra los productos con stock
 * igual o menor a su stock critico. Se pide al abrir la pantalla para ver el
 * inventario real del momento, no la copia del catalogo.
 */

import { db } from "../../services/db.js";
import { useCarga } from "../../services/useCarga.js";
import { useSesion } from "../../context/SesionContext.jsx";
import EstadoCarga from "../../components/EstadoCarga.jsx";
import TablaProductos from "./TablaProductos.jsx";

export default function ProductosCriticos() {
  const { puede } = useSesion();
  const carga = useCarga(() => db.listarCriticos(), []);
  const criticos = carga.datos || [];

  return (
    <>
      <div className="bt-admin-encabezado">
        <div>
          <h1>Productos criticos</h1>
          <p className="text-body-secondary mb-0">Productos cuyo stock es igual o menor a su stock critico. Conviene reponerlos.</p>
        </div>
      </div>

      <EstadoCarga cargando={carga.cargando} error={carga.error} onReintentar={carga.recargar} texto="Revisando el inventario...">
        <TablaProductos productos={criticos} puedeEditar={puede("productos.gestionar")} />
        <p className="text-body-secondary small" role="status">{criticos.length} productos en stock critico</p>
      </EstadoCarga>
    </>
  );
}
