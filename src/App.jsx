/**
 * Botanik — Raiz de la aplicacion.
 *
 * Orden de los proveedores y por que:
 *   1. Notificaciones: las demas capas necesitan poder avisar (sesion expirada).
 *   2. Sesion: antes de dibujar cualquier ruta se verifica si hay una sesion
 *      vigente (cookie de renovacion). Asi una ruta protegida no manda al login
 *      a un usuario que solo recargo la pagina.
 *   3. Catalogo: productos, categorias, etiquetas y regiones se piden una vez a
 *      la API. Sin catalogo no hay tienda que mostrar.
 *   4. Carrito: calcula sus totales contra el catalogo ya cargado.
 */

import { Routes, Route } from "react-router-dom";
import { SesionProvider } from "./context/SesionContext.jsx";
import { NotificacionProvider } from "./context/NotificacionContext.jsx";
import { CarritoProvider } from "./context/CarritoContext.jsx";
import Layout from "./components/Layout.jsx";
import EstadoCarga from "./components/EstadoCarga.jsx";
import NoEncontrado from "./pages/tienda/NoEncontrado.jsx";
import { db } from "./services/db.js";
import { useCarga } from "./services/useCarga.js";
import { rutasTienda } from "./rutas/tienda.jsx";
import { rutasContenidos } from "./rutas/contenidos.jsx";
import { rutasCuenta } from "./rutas/cuenta.jsx";
import { rutasCompra } from "./rutas/compra.jsx";
import { rutasAdmin } from "./rutas/admin.jsx";

function CatalogoListo({ children }) {
  const { cargando, error, recargar } = useCarga(() => db.cargarCatalogo(), []);

  if (cargando || error) {
    return (
      <div className="container py-5">
        <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} texto="Cargando el catalogo..." />
      </div>
    );
  }

  return children;
}

export default function App() {
  return (
    <NotificacionProvider>
      <SesionProvider>
        <CatalogoListo>
          <CarritoProvider>
            <Routes>
              <Route element={<Layout />}>
                {rutasTienda}
                {rutasContenidos}
                {rutasCuenta}
                {rutasCompra}
                <Route path="*" element={<NoEncontrado />} />
              </Route>
              {rutasAdmin}
            </Routes>
          </CarritoProvider>
        </CatalogoListo>
      </SesionProvider>
    </NotificacionProvider>
  );
}
