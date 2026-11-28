/**
 * Pruebas del cliente HTTP (comunicacion con la API REST).
 *
 * Mock: spyOn(window, "fetch") reemplaza la red. Cada prueba decide que
 * responde el "servidor", asi se verifica que el cliente arma bien la
 * solicitud, interpreta los errores y renueva el token cuando vence.
 */

import { api, ErrorApi } from "./api.js";

function respuesta(estado, cuerpo) {
  return Promise.resolve(new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), {
    status: estado,
    headers: { "Content-Type": "application/json" }
  }));
}

const SESION = {
  tokenAcceso: "token-1",
  tipoToken: "Bearer",
  expiraEnSegundos: 900,
  usuario: { run: "123456785", nombre: "Camila", tipo: "administrador" }
};

describe("api (cliente HTTP)", () => {
  beforeEach(() => {
    api.olvidarToken();
    api.configurar({ alCambiarSesion: () => {}, alExpirar: () => {} });
  });

  it("hace GET a /api/v1 y devuelve el JSON", async () => {
    spyOn(window, "fetch").and.returnValue(respuesta(200, [{ codigo: "PL-001" }]));

    const datos = await api.get("/productos");

    expect(datos[0].codigo).toBe("PL-001");
    const [url, opciones] = window.fetch.calls.mostRecent().args;
    expect(url).toBe("/api/v1/productos");
    expect(opciones.method).toBe("GET");
    expect(opciones.headers.Authorization).toBeUndefined();
  });

  it("despues del login envia el token en la cabecera Authorization", async () => {
    spyOn(window, "fetch").and.returnValues(respuesta(200, SESION), respuesta(200, []));

    await api.iniciarSesion("camila.rojas@profesor.duoc.cl", "botanik123");
    await api.get("/usuarios");

    const opciones = window.fetch.calls.mostRecent().args[1];
    expect(opciones.headers.Authorization).toBe("Bearer token-1");
    expect(api.tieneToken()).toBeTrue();
  });

  it("convierte un error de la API en ErrorApi con mensaje y errores por campo", async () => {
    spyOn(window, "fetch").and.returnValue(respuesta(409, {
      mensaje: "Ya existe un producto con el codigo PL-001.",
      errores: { codigo: "Ya existe un producto con el codigo PL-001." }
    }));

    try {
      await api.post("/productos", { codigo: "PL-001" });
      fail("deberia haber lanzado un error");
    } catch (error) {
      expect(error instanceof ErrorApi).toBeTrue();
      expect(error.estado).toBe(409);
      expect(error.errores.codigo).toContain("Ya existe");
    }
  });

  it("si el token vencio (401), lo renueva y repite la solicitud una vez", async () => {
    const renovada = { ...SESION, tokenAcceso: "token-2" };
    spyOn(window, "fetch").and.returnValues(
      respuesta(200, SESION),                                // login
      respuesta(401, { mensaje: "La sesion expiro." }),       // GET con token vencido
      respuesta(200, renovada),                              // POST /auth/renovar
      respuesta(200, [{ numero: "ORD-1001" }])               // reintento del GET
    );

    await api.iniciarSesion("camila.rojas@profesor.duoc.cl", "botanik123");
    const ordenes = await api.get("/boletas");

    expect(ordenes[0].numero).toBe("ORD-1001");
    expect(window.fetch.calls.argsFor(2)[0]).toBe("/api/v1/auth/renovar");
    expect(window.fetch.calls.argsFor(3)[1].headers.Authorization).toBe("Bearer token-2");
  });

  it("si la renovacion tambien falla, avisa que la sesion expiro", async () => {
    const alExpirar = jasmine.createSpy("alExpirar");
    api.configurar({ alExpirar });
    spyOn(window, "fetch").and.returnValues(
      respuesta(200, SESION),
      respuesta(401, { mensaje: "La sesion expiro." }),
      respuesta(401, { mensaje: "La sesion no es valida." })
    );

    await api.iniciarSesion("camila.rojas@profesor.duoc.cl", "botanik123");
    await expectAsync(api.get("/boletas")).toBeRejected();

    expect(alExpirar).toHaveBeenCalled();
    expect(api.tieneToken()).toBeFalse();
  });

  it("sin conexion con el servidor lanza un error legible", async () => {
    spyOn(window, "fetch").and.returnValue(Promise.reject(new TypeError("Failed to fetch")));

    await expectAsync(api.get("/productos")).toBeRejectedWith(jasmine.objectContaining({ estado: 0 }));
  });
});
