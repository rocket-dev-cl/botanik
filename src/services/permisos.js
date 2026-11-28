/**
 * Botanik — Permisos por perfil.
 *
 * Unico lugar donde se decide que puede hacer cada perfil en el frontend. Las
 * rutas (RutaProtegida), el menu del administrador y los botones de cada
 * pantalla preguntan aca con puede(usuario, "permiso"), en vez de repetir
 * comparaciones como usuario.tipo === "administrador" por todo el codigo.
 *
 * Refleja el Anexo 1:
 *   - Administrador: acceso total.
 *   - Vendedor: lista y detalle de productos, lista y detalle de ordenes.
 *     Nada mas aparece en su vista.
 *   - Cliente: solo la tienda.
 *
 * Esto es la experiencia de usuario, no la seguridad: aunque alguien manipule
 * el navegador, el backend vuelve a verificar el rol en cada solicitud y
 * responde 403. Las dos capas tienen que coincidir.
 */

const ADMIN = "administrador";
const VENDEDOR = "vendedor";

export const PERMISOS = {
  "admin.entrar": [ADMIN, VENDEDOR],
  "dashboard.ver": [ADMIN],
  "productos.ver": [ADMIN, VENDEDOR],
  "productos.gestionar": [ADMIN],
  "ordenes.ver": [ADMIN, VENDEDOR],
  "ordenes.cambiarEstado": [ADMIN],
  "categorias.gestionar": [ADMIN],
  "usuarios.gestionar": [ADMIN],
  "reportes.ver": [ADMIN],
  "perfil.editar": [ADMIN]
};

export function puede(usuario, permiso) {
  if (!usuario) {
    return false;
  }
  const perfiles = PERMISOS[permiso];
  return Array.isArray(perfiles) && perfiles.includes(usuario.tipo);
}

/** Primera pantalla del administrador segun el perfil. */
export function inicioAdmin(usuario) {
  return puede(usuario, "dashboard.ver") ? "/admin" : "/admin/ordenes";
}

/** A donde va el usuario despues de iniciar sesion. */
export function destinoSegunPerfil(usuario) {
  return puede(usuario, "admin.entrar") ? inicioAdmin(usuario) : "/";
}
