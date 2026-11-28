/**
 * Botanik — Detalle de un producto en el administrador (solo lectura).
 *
 * El Anexo 1 pide que el vendedor pueda ver la lista de productos y su
 * detalle, sin modificar nada. Esta ficha muestra todos los datos del
 * producto; el boton "Editar" solo existe para quien tiene el permiso
 * "productos.gestionar".
 */

import { Link, useParams } from "react-router-dom";
import { db } from "../../services/db.js";
import { formatearPrecio } from "../../services/formato.js";
import { useSesion } from "../../context/SesionContext.jsx";
import { nombreCategoria, enStockCritico } from "./utilidades.js";

export default function ProductoDetalle() {
  const { codigo } = useParams();
  const { puede } = useSesion();
  const producto = db.getProducto(codigo);

  if (!producto) {
    return (
      <div className="bt-vacio">
        <h1 className="h4">No encontramos el producto {codigo}</h1>
        <Link className="btn btn-primary" to="/admin/productos">Volver al listado</Link>
      </div>
    );
  }

  const categoria = db.getCategoria(producto.categoria);
  const subcategoria = categoria && categoria.subcategorias.find((sub) => sub.id === producto.subcategoria);
  const etiquetas = db.getEtiquetas().filter((etiqueta) => (producto.etiquetas || []).includes(etiqueta.id));

  return (
    <>
      <nav aria-label="Ruta de navegacion">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link to="/admin/productos">Productos</Link></li>
          <li className="breadcrumb-item active" aria-current="page">{producto.codigo}</li>
        </ol>
      </nav>

      <div className="bt-admin-encabezado">
        <div>
          <h1>{producto.nombre}</h1>
          <p className="text-body-secondary mb-0">Codigo {producto.codigo}</p>
        </div>
        {puede("productos.gestionar") && (
          <Link className="btn btn-primary" to={"/admin/productos/" + producto.codigo + "/editar"}>Editar</Link>
        )}
      </div>

      <section className="row g-4">
        <div className="col-12 col-md-4">
          {producto.imagen && <img className="img-fluid rounded bt-admin-foto" src={"/" + producto.imagen} alt={producto.nombre} />}
        </div>
        <div className="col-12 col-md-8">
          <div className="bt-ficha-orden">
            <h2>Ficha</h2>
            <dl>
              <dt>Categoria</dt><dd>{nombreCategoria(producto.categoria)}{subcategoria ? " / " + subcategoria.nombre : ""}</dd>
              <dt>Precio</dt><dd>{formatearPrecio(producto.precio)}</dd>
              {producto.precioOferta !== undefined && (<><dt>Precio oferta</dt><dd>{formatearPrecio(producto.precioOferta)}</dd></>)}
              <dt>Stock</dt>
              <dd>
                {producto.stock} unidades
                {Number(producto.stock) === 0 && <span className="bt-marca-agotado ms-1">agotado</span>}
                {Number(producto.stock) > 0 && enStockCritico(producto) && <span className="bt-marca-critica ms-1">critico</span>}
              </dd>
              <dt>Stock critico</dt><dd>{producto.stockCritico ?? "-"}</dd>
              <dt>Etiquetas</dt><dd>{etiquetas.length > 0 ? etiquetas.map((etiqueta) => etiqueta.nombre).join(", ") : "-"}</dd>
              <dt>Destacado</dt><dd>{producto.destacado ? "Si, aparece en el Home" : "No"}</dd>
            </dl>
          </div>
          {producto.descripcion && <p className="mt-3">{producto.descripcion}</p>}
        </div>
      </section>
    </>
  );
}
