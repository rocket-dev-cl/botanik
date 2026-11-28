/**
 * Botanik — Fuente de datos del frontend.
 *
 * En la entrega 2 este archivo simulaba una base de datos con localStorage.
 * Ahora es la capa que habla con la API REST de Spring Boot: los componentes
 * siguen llamando db.getProductos() o db.crearProducto() y no saben si los
 * datos vienen de un arreglo o de un servidor.
 *
 * DOS TIPOS DE DATOS, DOS ESTRATEGIAS
 *
 *   Catalogo (productos, categorias, etiquetas, regiones). Es publico y lo usa
 *   casi toda pantalla de la tienda. Se pide UNA vez al abrir la aplicacion
 *   (cargarCatalogo, cuatro solicitudes en paralelo) y se guarda en memoria.
 *   Despues se lee de forma sincronica, sin esperar a la red en cada render.
 *   Cuando el administrador crea, edita o elimina, la respuesta del servidor
 *   actualiza esa copia; tras una compra se vuelve a pedir el stock.
 *
 *   Datos privados (usuarios, ordenes). Requieren sesion y cambian seguido.
 *   No se guardan: cada pantalla los pide al abrirse (metodos asincronicos).
 *
 * Las escrituras devuelven { ok, mensaje, dato, errores }. "errores" trae los
 * mensajes por campo que manda el backend, para mostrarlos junto a cada input.
 *
 * Es un objeto para que las pruebas puedan reemplazar metodos con spyOn.
 */

import { api } from "./api.js";
import { ESTADOS_ORDEN } from "../data/estados.js";

export const CLAVES = {
  carrito: "botanik_carrito",
  cupon: "botanik_cupon",
  ultimaCompra: "botanik_ultima_compra",
  cierreSesion: "botanik_cierre_sesion",
  haySesion: "botanik_hay_sesion"
};

/* localStorage con manejo de errores (modo privado, cuota llena). Lo usa el carrito. */
export const Almacen = {
  leer(clave, respaldo) {
    try {
      const crudo = localStorage.getItem(clave);
      return crudo === null ? respaldo : JSON.parse(crudo);
    } catch (error) {
      return respaldo;
    }
  },

  escribir(clave, valor) {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
      return true;
    } catch (error) {
      return false;
    }
  },

  borrar(clave) {
    try {
      localStorage.removeItem(clave);
    } catch (error) {
      // Sin almacenamiento disponible no hay nada que borrar.
    }
  }
};

const catalogo = {
  productos: [],
  categorias: [],
  etiquetas: [],
  regiones: []
};

function exito(mensaje, dato) {
  return { ok: true, mensaje, dato: dato === undefined ? null : dato, errores: {} };
}

function fallo(error) {
  return {
    ok: false,
    mensaje: error.mensaje || error.message || "No se pudo completar la operacion.",
    dato: null,
    errores: error.errores || {},
    estado: error.estado
  };
}

/* Ejecuta una escritura y la traduce a { ok, mensaje, ... } sin lanzar. */
async function escribir(promesa, mensaje, alTerminar) {
  try {
    const dato = await promesa;
    if (alTerminar) {
      alTerminar(dato);
    }
    return exito(mensaje, dato);
  } catch (error) {
    return fallo(error);
  }
}

function reemplazar(lista, campo, valor, nuevo) {
  return lista.map((item) => (item[campo] === valor ? nuevo : item));
}

export const db = {
  // -------------------------------------------------------------- Catalogo
  async cargarCatalogo() {
    const [productos, categorias, etiquetas, regiones] = await Promise.all([
      api.get("/productos"),
      api.get("/categorias"),
      api.get("/etiquetas"),
      api.get("/regiones")
    ]);

    catalogo.productos = productos;
    catalogo.categorias = categorias;
    catalogo.etiquetas = etiquetas;
    catalogo.regiones = regiones;
    return catalogo;
  },

  /** Despues de una compra el stock cambio en el servidor: se vuelve a pedir. */
  async recargarProductos() {
    catalogo.productos = await api.get("/productos");
    return catalogo.productos;
  },

  // ------------------------------------------------------------- Productos
  getProductos() {
    return catalogo.productos;
  },

  getProducto(codigo) {
    return catalogo.productos.find((producto) => producto.codigo === codigo) || null;
  },

  listarCriticos() {
    return api.get("/productos/criticos");
  },

  crearProducto(producto) {
    return escribir(api.post("/productos", producto), "Producto creado.", (creado) => {
      catalogo.productos = [...catalogo.productos, creado];
    });
  },

  actualizarProducto(codigo, producto) {
    return escribir(api.put("/productos/" + encodeURIComponent(codigo), producto), "Producto actualizado.", (actualizado) => {
      catalogo.productos = reemplazar(catalogo.productos, "codigo", codigo, actualizado);
    });
  },

  eliminarProducto(codigo) {
    return escribir(api.eliminar("/productos/" + encodeURIComponent(codigo)), "Producto eliminado.", () => {
      catalogo.productos = catalogo.productos.filter((producto) => producto.codigo !== codigo);
    });
  },

  // ------------------------------------------------------------ Categorias
  getCategorias() {
    return catalogo.categorias;
  },

  getCategoria(id) {
    return catalogo.categorias.find((categoria) => categoria.id === id) || null;
  },

  crearCategoria(categoria) {
    return escribir(api.post("/categorias", categoria), "Categoria creada.", (creada) => {
      catalogo.categorias = [...catalogo.categorias, creada];
    });
  },

  actualizarCategoria(id, categoria) {
    return escribir(api.put("/categorias/" + encodeURIComponent(id), categoria), "Categoria actualizada.", (actualizada) => {
      catalogo.categorias = reemplazar(catalogo.categorias, "id", id, actualizada);
    });
  },

  eliminarCategoria(id) {
    return escribir(api.eliminar("/categorias/" + encodeURIComponent(id)), "Categoria eliminada.", () => {
      catalogo.categorias = catalogo.categorias.filter((categoria) => categoria.id !== id);
      catalogo.etiquetas = catalogo.etiquetas.filter((etiqueta) => etiqueta.categoria !== id);
    });
  },

  getEtiquetas() {
    return catalogo.etiquetas;
  },

  // -------------------------------------------------------------- Regiones
  getRegiones() {
    return catalogo.regiones;
  },

  getComunas(idRegion) {
    const region = catalogo.regiones.find((item) => item.id === idRegion);
    return region ? region.comunas : [];
  },

  // -------------------------------------------------------------- Usuarios
  listarUsuarios() {
    return api.get("/usuarios");
  },

  obtenerUsuario(run) {
    return api.get("/usuarios/" + encodeURIComponent(run));
  },

  ordenesDeUsuario(run) {
    return api.get("/usuarios/" + encodeURIComponent(run) + "/boletas");
  },

  crearUsuario(usuario) {
    return escribir(api.post("/usuarios", usuario), "Usuario creado.");
  },

  actualizarUsuario(run, usuario) {
    return escribir(api.put("/usuarios/" + encodeURIComponent(run), usuario), "Usuario actualizado.");
  },

  eliminarUsuario(run) {
    return escribir(api.eliminar("/usuarios/" + encodeURIComponent(run)), "Usuario eliminado.");
  },

  // ---------------------------------------------------- Ordenes (boletas)
  getEstadosOrden() {
    return ESTADOS_ORDEN;
  },

  listarOrdenes() {
    return api.get("/boletas");
  },

  obtenerOrden(numero) {
    return api.get("/boletas/" + encodeURIComponent(numero));
  },

  cambiarEstadoOrden(numero, estado) {
    return escribir(api.patch("/boletas/" + encodeURIComponent(numero) + "/estado", { estado }), "Estado actualizado.");
  },

  /** Registra una compra. El servidor calcula precios, descuento y numero. */
  crearOrden(compra) {
    return escribir(api.post("/boletas", compra), "Compra registrada.");
  },

  /* La ultima compra se guarda en la pestana para que la pagina de compra
     exitosa se pueda recargar: un invitado no tiene permiso para pedirla a la API. */
  guardarUltimaCompra(orden) {
    try {
      sessionStorage.setItem(CLAVES.ultimaCompra, JSON.stringify(orden));
    } catch (error) {
      // Sin almacenamiento la pagina igual funciona mientras no se recargue.
    }
  },

  ultimaCompra(numero) {
    try {
      const orden = JSON.parse(sessionStorage.getItem(CLAVES.ultimaCompra));
      return orden && orden.numero === numero ? orden : null;
    } catch (error) {
      return null;
    }
  }
};
