/**
 * Prueba de RENDERIZADO DE LISTA con permisos: el menu del administrador solo
 * dibuja las opciones que el perfil puede usar. Las demas no existen en el DOM.
 */

import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminLayout from "./AdminLayout.jsx";
import ConSesion, { USUARIOS_PRUEBA } from "../pruebas/ConSesion.jsx";

function opcionesDelMenu(usuario) {
  render(
    <ConSesion usuario={usuario}>
      <MemoryRouter>
        <AdminLayout />
      </MemoryRouter>
    </ConSesion>
  );
  const menu = screen.getByRole("navigation", { name: "Menu del administrador" });
  return Array.from(menu.querySelectorAll("a")).map((enlace) => enlace.textContent);
}

describe("AdminLayout", () => {
  it("el administrador ve todas las secciones", () => {
    const opciones = opcionesDelMenu(USUARIOS_PRUEBA.administrador);

    expect(opciones).toContain("Usuarios");
    expect(opciones).toContain("Reportes");
    expect(opciones.length).toBe(9);
  });

  it("el vendedor solo ve Ordenes y Productos", () => {
    expect(opcionesDelMenu(USUARIOS_PRUEBA.vendedor)).toEqual(["Ordenes", "Productos", "Ver la tienda"]);
  });
});
