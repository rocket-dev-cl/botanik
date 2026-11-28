/**
 * Botanik — Estados de una orden (boleta).
 *
 * Es la misma lista del enum EstadoBoleta del backend. Se deja aca porque no
 * cambia nunca y la necesitan pantallas que se dibujan antes de pedir datos
 * (filtros, etiquetas de color).
 */

export const ESTADOS_ORDEN = [
  { id: "pendiente", nombre: "Pendiente" },
  { id: "preparacion", nombre: "En preparacion" },
  { id: "despachada", nombre: "Despachada" },
  { id: "entregada", nombre: "Entregada" },
  { id: "cancelada", nombre: "Cancelada" }
];
