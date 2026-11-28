/**
 * Pruebas del pago. Mock: spyOn(db, "crearOrden") reemplaza la llamada a
 * POST /api/v1/boletas, asi no se crean boletas reales.
 */

import { pago } from "./pago.js";
import { db } from "./db.js";

const CLIENTE = {
  nombre: "Pedro", apellidos: "Soto", correo: "pedro@gmail.com",
  calle: "Los Crisantemos 123", departamento: "603", region: "13", comuna: "13101", indicaciones: ""
};

function compra(simularRechazo = false) {
  return {
    cliente: CLIENTE,
    lineas: [{ codigo: "PL-001", nombre: "Monstera deliciosa", precio: 24990, cantidad: 2 }],
    cupon: { codigo: "BOTANIK10" },
    simularRechazo
  };
}

describe("pago.procesar", () => {
  beforeEach(() => {
    spyOn(db, "recargarProductos").and.returnValue(Promise.resolve([]));
    spyOn(db, "guardarUltimaCompra");
  });

  it("envia a la API solo codigo y cantidad, nunca el precio", async () => {
    spyOn(db, "crearOrden").and.returnValue(Promise.resolve({ ok: true, dato: { numero: "ORD-1013" } }));

    const respuesta = await pago.procesar(compra());

    expect(respuesta.ok).toBeTrue();
    const enviada = db.crearOrden.calls.mostRecent().args[0];
    expect(enviada.lineas).toEqual([{ codigo: "PL-001", cantidad: 2 }]);
    expect(enviada.direccion).toBe("Los Crisantemos 123, 603");
    expect(enviada.cupon).toBe("BOTANIK10");
    expect(db.recargarProductos).toHaveBeenCalled();
  });

  it("si se simula el rechazo no llama a la API", async () => {
    spyOn(db, "crearOrden");

    const respuesta = await pago.procesar(compra(true));

    expect(respuesta.ok).toBeFalse();
    expect(db.crearOrden).not.toHaveBeenCalled();
  });

  it("si la API responde sin stock, el pago se rechaza con ese motivo", async () => {
    spyOn(db, "crearOrden").and.returnValue(Promise.resolve({
      ok: false, mensaje: "No queda stock suficiente de Monstera deliciosa. Disponible: 1."
    }));

    const respuesta = await pago.procesar(compra());

    expect(respuesta.ok).toBeFalse();
    expect(respuesta.motivo).toContain("stock");
  });
});
