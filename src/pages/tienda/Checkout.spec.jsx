/**
 * Pruebas del checkout.
 *
 * ESTADO: al escribir en el formulario, el estado cambia y el input muestra el
 * nuevo valor.
 * EVENTO: el clic en "Pagar ahora" ejecuta pago.procesar con los datos de la
 * compra. pago.procesar es un mock (spyOn): la prueba no crea boletas reales.
 *
 * El catalogo y las regiones tambien son mocks: en la aplicacion vienen de la
 * API, aca se entregan fijos con spyOn sobre db.
 */

import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { NotificacionProvider } from "../../context/NotificacionContext.jsx";
import { CarritoProvider } from "../../context/CarritoContext.jsx";
import ConSesion from "../../pruebas/ConSesion.jsx";
import { CLAVES, db } from "../../services/db.js";
import { pago } from "../../services/pago.js";
import Checkout from "./Checkout.jsx";

const MONSTERA = { codigo: "PL-001", nombre: "Monstera deliciosa", precio: 24990, stock: 18, imagen: "img/productos/pl-001.jpg" };
const REGIONES = [{ id: "13", nombre: "Metropolitana", comunas: [{ id: "13101", nombre: "Santiago" }] }];

function renderizarCheckout() {
  render(
    <MemoryRouter>
      <ConSesion usuario={null}>
        <NotificacionProvider>
          <CarritoProvider>
            <Checkout />
          </CarritoProvider>
        </NotificacionProvider>
      </ConSesion>
    </MemoryRouter>
  );
}

function escribir(etiqueta, valor) {
  fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });
}

describe("Checkout", () => {
  beforeEach(() => {
    // Un carrito con dos Monsteras y sin sesion iniciada.
    localStorage.clear();
    localStorage.setItem(CLAVES.carrito, JSON.stringify([{ codigo: "PL-001", cantidad: 2 }]));
    spyOn(db, "getProductos").and.returnValue([MONSTERA]);
    spyOn(db, "getProducto").and.returnValue(MONSTERA);
    spyOn(db, "getRegiones").and.returnValue(REGIONES);
    spyOn(db, "getComunas").and.returnValue(REGIONES[0].comunas);
  });

  afterAll(() => {
    localStorage.clear();
  });

  it("actualiza el estado del formulario cuando el usuario escribe", () => {
    renderizarCheckout();
    const nombre = screen.getByLabelText(/^Nombre/);

    expect(nombre.value).toBe("");
    fireEvent.change(nombre, { target: { value: "Pedro" } });
    expect(nombre.value).toBe("Pedro");
  });

  it("al hacer clic en Pagar ahora ejecuta el pago con los datos de la compra", async () => {
    spyOn(pago, "procesar").and.returnValue(Promise.resolve({ ok: true, orden: { numero: "ORD-2000" } }));
    renderizarCheckout();

    escribir(/^Nombre/, "Pedro");
    escribir(/^Apellidos/, "Soto");
    escribir(/^Correo/, "pedro@gmail.com");
    escribir(/^Calle/, "Los Crisantemos 123");
    escribir(/^Region/, "13");
    escribir(/^Comuna/, "13101");

    fireEvent.click(screen.getByRole("button", { name: /Pagar ahora/ }));

    await waitFor(() => expect(pago.procesar).toHaveBeenCalledTimes(1));
    const compra = pago.procesar.calls.mostRecent().args[0];
    expect(compra.cliente.nombre).toBe("Pedro");
    expect(compra.lineas[0].cantidad).toBe(2);
  });
});
