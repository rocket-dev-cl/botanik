/**
 * Prueba de RENDERIZADO CONDICIONAL del control de acceso: la misma ruta
 * muestra la pagina o redirige segun el perfil de la sesion.
 */

import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import RutaProtegida from "./RutaProtegida.jsx";
import ConSesion, { USUARIOS_PRUEBA } from "../pruebas/ConSesion.jsx";

function visitar(usuario, ruta = "/admin/usuarios") {
  render(
    <ConSesion usuario={usuario}>
      <MemoryRouter initialEntries={[ruta]}>
        <Routes>
          <Route path="/admin/usuarios" element={<RutaProtegida permiso="usuarios.gestionar"><h1>Usuarios</h1></RutaProtegida>} />
          <Route path="/admin/ordenes" element={<h1>Ordenes</h1>} />
          <Route path="/login" element={<h1>Login</h1>} />
          <Route path="/" element={<h1>Tienda</h1>} />
        </Routes>
      </MemoryRouter>
    </ConSesion>
  );
  return screen.getByRole("heading").textContent;
}

describe("RutaProtegida", () => {
  it("muestra la pagina al administrador", () => {
    expect(visitar(USUARIOS_PRUEBA.administrador)).toBe("Usuarios");
  });

  it("al vendedor que escribe la URL a mano lo devuelve a ordenes", () => {
    expect(visitar(USUARIOS_PRUEBA.vendedor)).toBe("Ordenes");
  });

  it("al cliente lo devuelve a la tienda", () => {
    expect(visitar(USUARIOS_PRUEBA.cliente)).toBe("Tienda");
  });

  it("sin sesion manda al login", () => {
    expect(visitar(null)).toBe("Login");
  });
});
