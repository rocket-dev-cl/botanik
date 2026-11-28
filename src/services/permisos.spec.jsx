/**
 * Pruebas de la matriz de permisos: lo que pide el Anexo 1 para cada perfil.
 */

import { puede, inicioAdmin, destinoSegunPerfil } from "./permisos.js";
import { USUARIOS_PRUEBA } from "../pruebas/ConSesion.jsx";

const { administrador, vendedor, cliente } = USUARIOS_PRUEBA;

describe("permisos por perfil", () => {
  it("el administrador tiene acceso total", () => {
    ["dashboard.ver", "productos.gestionar", "usuarios.gestionar", "ordenes.cambiarEstado", "reportes.ver"]
      .forEach((permiso) => expect(puede(administrador, permiso)).withContext(permiso).toBeTrue());
  });

  it("el vendedor solo ve productos y ordenes, sin modificar", () => {
    expect(puede(vendedor, "productos.ver")).toBeTrue();
    expect(puede(vendedor, "ordenes.ver")).toBeTrue();
    expect(puede(vendedor, "productos.gestionar")).toBeFalse();
    expect(puede(vendedor, "ordenes.cambiarEstado")).toBeFalse();
    expect(puede(vendedor, "usuarios.gestionar")).toBeFalse();
    expect(puede(vendedor, "dashboard.ver")).toBeFalse();
  });

  it("el cliente y el visitante no entran al administrador", () => {
    expect(puede(cliente, "admin.entrar")).toBeFalse();
    expect(puede(null, "admin.entrar")).toBeFalse();
  });

  it("cada perfil tiene su pantalla de inicio", () => {
    expect(inicioAdmin(administrador)).toBe("/admin");
    expect(inicioAdmin(vendedor)).toBe("/admin/ordenes");
    expect(destinoSegunPerfil(cliente)).toBe("/");
  });
});
