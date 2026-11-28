/**
 * Botanik — Pago.
 *
 * No hay pasarela real. procesar() decide si el pago se aprueba o se rechaza:
 *   1. Si el cliente marco "simular pago rechazado", se rechaza sin llamar a la API.
 *   2. Si no, se envia la compra a POST /api/v1/boletas. El servidor valida el
 *      stock, calcula precios y descuento, descuenta el inventario y devuelve
 *      la boleta. Si falta stock, responde 409 y el pago se rechaza con ese motivo.
 *
 * Al servidor solo viajan codigo y cantidad de cada linea, nunca el precio.
 *
 * Es un objeto y no una funcion suelta para que la prueba del checkout pueda
 * reemplazarlo con spyOn(pago, "procesar").
 */

import { db } from "./db.js";

export const pago = {
  async procesar({ cliente, lineas, cupon, simularRechazo }) {
    if (simularRechazo) {
      return { ok: false, motivo: "El banco rechazo la transaccion." };
    }

    const respuesta = await db.crearOrden({
      nombre: cliente.nombre,
      apellidos: cliente.apellidos,
      correo: cliente.correo,
      region: cliente.region,
      comuna: cliente.comuna,
      direccion: cliente.calle + (cliente.departamento ? ", " + cliente.departamento : ""),
      indicaciones: cliente.indicaciones,
      cupon: cupon ? cupon.codigo : null,
      lineas: lineas.map((linea) => ({ codigo: linea.codigo, cantidad: linea.cantidad }))
    });

    if (!respuesta.ok) {
      return { ok: false, motivo: respuesta.mensaje };
    }

    db.guardarUltimaCompra(respuesta.dato);

    // El stock cambio en el servidor; se actualiza la copia local del catalogo.
    try {
      await db.recargarProductos();
    } catch (error) {
      // La compra ya quedo registrada; el stock se refresca en la proxima carga.
    }

    return { ok: true, orden: respuesta.dato };
  }
};
