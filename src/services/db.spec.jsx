/**
 * Pruebas de la fuente de datos (db.js).
 *
 * Mock: spyOn sobre los metodos de api reemplaza al servidor. Se verifica que
 * db llame al endpoint correcto, mantenga al dia la copia del catalogo y
 * traduzca los errores a { ok, mensaje, errores } para los formularios.
 */

import { db } from "./db.js";
import { api, ErrorApi } from "./api.js";

const CATALOGO = {
  "/productos": [{ codigo: "PL-001", nombre: "Monstera deliciosa", precio: 24990, stock: 18, categoria: "plantas" }],
  "/categorias": [{ id: "plantas", nombre: "Plantas", subcategorias: [{ id: "interior", nombre: "Interior" }] }],
  "/etiquetas": [{ id: "suculenta", nombre: "Suculenta", categoria: "plantas", eje: "tipo" }],
  "/regiones": [{ id: "13", nombre: "Metropolitana", comunas: [{ id: "13101", nombre: "Santiago" }] }]
};

describe("db (capa de datos sobre la API)", () => {
  beforeEach(async () => {
    spyOn(api, "get").and.callFake((ruta) => Promise.resolve(CATALOGO[ruta]));
    await db.cargarCatalogo();
  });

  it("carga el catalogo con cuatro solicitudes y lo deja disponible sin esperar", () => {
    expect(api.get).toHaveBeenCalledTimes(4);
    expect(db.getProducto("PL-001").nombre).toBe("Monstera deliciosa");
    expect(db.getCategoria("plantas").subcategorias.length).toBe(1);
    expect(db.getComunas("13")[0].nombre).toBe("Santiago");
  });

  it("al crear un producto lo envia por POST y lo agrega a la copia local", async () => {
    const nuevo = { codigo: "PL-999", nombre: "Prueba", precio: 1000, stock: 3, categoria: "plantas" };
    spyOn(api, "post").and.returnValue(Promise.resolve(nuevo));

    const respuesta = await db.crearProducto(nuevo);

    expect(api.post).toHaveBeenCalledWith("/productos", nuevo);
    expect(respuesta.ok).toBeTrue();
    expect(db.getProducto("PL-999")).not.toBeNull();
  });

  it("si la API rechaza, devuelve el mensaje y los errores por campo sin tocar el catalogo", async () => {
    spyOn(api, "post").and.returnValue(Promise.reject(
      new ErrorApi(409, "Ya existe un producto con el codigo PL-001.", { codigo: "Ya existe un producto con el codigo PL-001." })));

    const respuesta = await db.crearProducto({ codigo: "PL-001" });

    expect(respuesta.ok).toBeFalse();
    expect(respuesta.errores.codigo).toContain("Ya existe");
    expect(db.getProductos().length).toBe(1);
  });

  it("actualiza y elimina en la API y en la copia local", async () => {
    spyOn(api, "put").and.returnValue(Promise.resolve({ ...CATALOGO["/productos"][0], precio: 1 }));
    spyOn(api, "eliminar").and.returnValue(Promise.resolve(null));

    await db.actualizarProducto("PL-001", { precio: 1 });
    expect(db.getProducto("PL-001").precio).toBe(1);

    await db.eliminarProducto("PL-001");
    expect(api.eliminar).toHaveBeenCalledWith("/productos/PL-001");
    expect(db.getProducto("PL-001")).toBeNull();
  });

  it("cambia el estado de una orden con PATCH", async () => {
    spyOn(api, "patch").and.returnValue(Promise.resolve({ numero: "ORD-1001", estado: "despachada" }));

    const respuesta = await db.cambiarEstadoOrden("ORD-1001", "despachada");

    expect(api.patch).toHaveBeenCalledWith("/boletas/ORD-1001/estado", { estado: "despachada" });
    expect(respuesta.dato.estado).toBe("despachada");
  });
});
