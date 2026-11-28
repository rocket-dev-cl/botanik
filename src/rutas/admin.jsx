/**
 * Rutas del administrador.
 * Cada modulo registra sus rutas en su propio archivo para que dos ramas no
 * editen el mismo listado al mismo tiempo.
 *
 * Todo /admin exige el permiso "admin.entrar" (administrador o vendedor) y,
 * ademas, cada pagina exige el suyo. El vendedor solo tiene productos y
 * ordenes (lista y detalle); si escribe a mano otra URL, RutaProtegida lo
 * devuelve al historial de ordenes. Los permisos estan en services/permisos.js.
 */

import { Route } from "react-router-dom";
import RutaProtegida from "../components/RutaProtegida.jsx";
import AdminLayout from "../components/AdminLayout.jsx";
import Dashboard from "../pages/admin/Dashboard.jsx";
import Ordenes from "../pages/admin/Ordenes.jsx";
import OrdenDetalle from "../pages/admin/OrdenDetalle.jsx";
import Productos from "../pages/admin/Productos.jsx";
import ProductoDetalle from "../pages/admin/ProductoDetalle.jsx";
import ProductoForm from "../pages/admin/ProductoForm.jsx";
import ProductosCriticos from "../pages/admin/ProductosCriticos.jsx";
import Categorias from "../pages/admin/Categorias.jsx";
import CategoriaForm from "../pages/admin/CategoriaForm.jsx";
import Usuarios from "../pages/admin/Usuarios.jsx";
import UsuarioForm from "../pages/admin/UsuarioForm.jsx";
import UsuarioHistorial from "../pages/admin/UsuarioHistorial.jsx";
import Reportes from "../pages/admin/Reportes.jsx";
import Perfil from "../pages/admin/Perfil.jsx";

function con(permiso, pagina) {
  return <RutaProtegida permiso={permiso}>{pagina}</RutaProtegida>;
}

export const rutasAdmin = [
  <Route key="admin" path="/admin" element={con("admin.entrar", <AdminLayout />)}>
    <Route index element={con("dashboard.ver", <Dashboard />)} />
    <Route path="ordenes" element={con("ordenes.ver", <Ordenes />)} />
    <Route path="ordenes/:numero" element={con("ordenes.ver", <OrdenDetalle />)} />
    <Route path="productos" element={con("productos.ver", <Productos />)} />
    <Route path="productos/nuevo" element={con("productos.gestionar", <ProductoForm />)} />
    <Route path="productos/:codigo" element={con("productos.ver", <ProductoDetalle />)} />
    <Route path="productos/:codigo/editar" element={con("productos.gestionar", <ProductoForm />)} />
    <Route path="productos-criticos" element={con("productos.gestionar", <ProductosCriticos />)} />
    <Route path="categorias" element={con("categorias.gestionar", <Categorias />)} />
    <Route path="categorias/nueva" element={con("categorias.gestionar", <CategoriaForm />)} />
    <Route path="categorias/:id/editar" element={con("categorias.gestionar", <CategoriaForm />)} />
    <Route path="usuarios" element={con("usuarios.gestionar", <Usuarios />)} />
    <Route path="usuarios/nuevo" element={con("usuarios.gestionar", <UsuarioForm />)} />
    <Route path="usuarios/:run/editar" element={con("usuarios.gestionar", <UsuarioForm />)} />
    <Route path="usuarios/:run/historial" element={con("usuarios.gestionar", <UsuarioHistorial />)} />
    <Route path="reportes" element={con("reportes.ver", <Reportes />)} />
    <Route path="perfil" element={con("perfil.editar", <Perfil />)} />
  </Route>
];
