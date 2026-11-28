/**
 * Prueba de RENDERIZADO DE LISTA: la tabla del administrador dibuja una fila
 * por cada producto que entrega la fuente de datos, y las acciones dependen
 * del perfil.
 *
 * Mock: spyOn reemplaza db.getProductos por una lista fija de 3 productos, asi
 * la prueba no depende del catalogo real ni de la API.
 */

import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { db } from "../../services/db.js";
import { NotificacionProvider } from "../../context/NotificacionContext.jsx";
import ConSesion, { USUARIOS_PRUEBA } from "../../pruebas/ConSesion.jsx";
import Productos from "./Productos.jsx";

const PRODUCTOS_FALSOS = [
  { codigo: "PL-001", nombre: "Monstera", precio: 1000, stock: 10, stockCritico: 2, categoria: "plantas" },
  { codigo: "MC-001", nombre: "Macetero", precio: 2000, stock: 1, stockCritico: 3, categoria: "maceteros" },
  { codigo: "HR-001", nombre: "Tijera", precio: 3000, stock: 0, stockCritico: 1, categoria: "herramientas" }
];

function renderizar(usuario) {
  render(
    <MemoryRouter>
      <ConSesion usuario={usuario}>
        <NotificacionProvider>
          <Productos />
        </NotificacionProvider>
      </ConSesion>
    </MemoryRouter>
  );
}

describe("Admin > Productos", () => {
  beforeEach(() => {
    spyOn(db, "getProductos").and.returnValue(PRODUCTOS_FALSOS);
  });

  it("muestra una fila por cada producto de la lista", () => {
    renderizar(USUARIOS_PRUEBA.administrador);

    // 1 fila de encabezado + 3 productos.
    expect(screen.getAllByRole("row").length).toBe(4);
    expect(screen.getByText("Monstera")).toBeTruthy();
    expect(screen.getByText("Tijera")).toBeTruthy();
    expect(db.getProductos).toHaveBeenCalled();
  });

  it("el vendedor ve los productos pero no los botones para modificarlos", () => {
    renderizar(USUARIOS_PRUEBA.vendedor);

    expect(screen.getAllByText("Ver").length).toBe(3);
    expect(screen.queryByText("Editar")).toBeNull();
    expect(screen.queryByText("Eliminar")).toBeNull();
    expect(screen.queryByText("Nuevo producto")).toBeNull();
  });
});
