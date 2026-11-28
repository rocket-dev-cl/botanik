# Botanik

Sitio de comercio electrónico para un vivero: catálogo de plantas, maceteros,
sustratos, fertilizantes y herramientas de jardinería, con carrito de compras,
checkout y un módulo de administración.

Este repositorio es el **frontend**. La API REST vive en
[`botanik-backend`](https://github.com/rocket-dev-cl/botanik-backend).

## Estado

**Entrega 3.** El frontend en React de la entrega 2 se conectó a una API REST
hecha con **Spring Boot** y **MySQL**. Los datos dejaron de vivir en arreglos y en
`localStorage`: el catálogo, los usuarios y las boletas se leen y escriben en el
servidor. El inicio de sesión es real, con **JWT** y roles, y el acceso a cada
pantalla depende del perfil.

| Versión | Dónde |
|---|---|
| Entrega 1: HTML, CSS y JavaScript | tag [`entrega-1`](../../tree/entrega-1) |
| Entrega 2: React sin servidor | tag [`entrega-2`](../../tree/entrega-2) |
| Entrega 3: React + API REST | `main` |

## Cómo ejecutarlo

Requiere Node.js 18 o superior y **el backend encendido** en `http://localhost:8080`
(ver el README de `botanik-backend`).

```
npm install
npm run dev       # sitio en http://localhost:5173
npm test          # pruebas unitarias con Karma + Jasmine y reporte de cobertura
npm run test:ver  # las mismas pruebas en un Chrome visible, con la pagina de Jasmine
npm run build     # version de produccion en dist/
```

En desarrollo, Vite reenvía todo lo que empieza con `/api` al backend
(`vite.config.js`). Si la API corre en otra dirección, copiar `.env.example` como
`.env` y completar `VITE_API_URL`.

Cuentas de prueba (todas con la contraseña `botanik123`):

| Perfil | Correo | Qué ve |
|---|---|---|
| Administrador | `camila.rojas@profesor.duoc.cl` | Todo |
| Vendedor | `v.cortes@duoc.cl` | Productos y órdenes, sin modificar |
| Cliente | `josefa.navarro@gmail.com` | Solo la tienda |

Cupones: `BOTANIK10`, `BIENVENIDA`, `VERDE5000`.

## Tecnologías

- React 18 con React Router
- Vite para desarrollo y construcción, con proxy hacia la API
- `fetch` nativo para la comunicación REST, sin librerías
- Bootstrap 5 como base responsiva, con hoja de estilos propia por encima
- Jasmine + Karma + Testing Library para las pruebas unitarias, karma-coverage para la cobertura

## Estructura

```
botanik/
├── index.html                  Única página: React monta la app en #root
├── public/img/                 Imágenes, servidas tal cual
├── src/
│   ├── main.jsx                Punto de entrada: estilos, Bootstrap y router
│   ├── App.jsx                 Proveedores, carga del catálogo y rutas
│   ├── data/                   Contenido fijo: artículos del blog y estados de una orden
│   ├── services/
│   │   ├── api.js              Cliente HTTP: token en memoria y renovación automática
│   │   ├── db.js               Capa de datos sobre la API (catálogo en caché)
│   │   ├── permisos.js         Qué puede hacer cada perfil
│   │   ├── useCarga.js         Hook para cargar datos de la API en una pantalla
│   │   ├── carrito.js          Cálculos del carrito y cupones
│   │   ├── pago.js             Envía la compra a la API
│   │   ├── validaciones.js     Reglas de validación de formularios
│   │   └── formato.js          Precios, fechas y rutas de imagen
│   ├── context/                Estado compartido: sesión (JWT), carrito y avisos
│   ├── components/             Piezas reutilizables (tarjeta, grilla, ruta protegida...)
│   ├── pages/tienda/           Una vista por ruta de la tienda
│   ├── pages/admin/            Una vista por ruta del administrador
│   ├── pruebas/                Apoyo para las pruebas (sesión de prueba)
│   ├── rutas/                  Rutas de cada módulo, en archivos separados
│   └── styles/                 estilos.css y admin.css
├── vite.config.js              Proxy /api -> http://localhost:8080
├── karma.conf.cjs              Configuración de las pruebas
└── babel.config.cjs            Compilación de JSX para las pruebas
```

## Integración con la API

### Flujo de datos

**Catálogo: se pide una vez y se guarda en memoria.** Al abrir la aplicación,
`db.cargarCatalogo()` hace cuatro solicitudes en paralelo (`/productos`,
`/categorias`, `/etiquetas` y `/regiones`). Desde ahí cualquier pantalla de la tienda
lo lee sin volver a la red. Cuando el administrador crea, edita o elimina, la
respuesta del servidor actualiza esa copia. Después de una compra se vuelve a pedir
el stock.

**Datos privados: se piden al abrir cada pantalla.** Usuarios y órdenes requieren
sesión y cambian seguido, así que no se guardan. Cada pantalla los carga con el hook
`useCarga`, que muestra un indicador mientras llegan y un botón para reintentar si
fallan.

**Las escrituras devuelven `{ ok, mensaje, errores }`.** Si la API rechaza un dato
(un RUN ya registrado, un código repetido), responde qué campo falló y el formulario
muestra el mensaje junto a ese campo.

### Sesión

- El **token de acceso** (JWT, 15 minutos) vive solo en memoria, dentro de `api.js`.
  No se guarda en `localStorage`: un script malicioso no tendría de dónde leerlo.
- El **token de renovación** (7 días) está en una cookie `httpOnly` que JavaScript no
  puede leer. Al recargar la página, `SesionContext` la usa para pedir un JWT nuevo:
  así la sesión sobrevive a la recarga.
- Un minuto antes de que venza el JWT se renueva solo. Si igual llega un `401`,
  `api.js` lo renueva y repite la solicitud.
- Al cerrar sesión en una pestaña, las demás se enteran y cierran la suya.

### Restricciones de acceso

`services/permisos.js` define qué puede hacer cada perfil, y lo usan tres capas:

1. **Rutas**: `RutaProtegida` exige un permiso. Si un vendedor escribe
   `/admin/usuarios` a mano, vuelve a su historial de órdenes.
2. **Menú**: el menú del administrador solo dibuja las opciones permitidas.
3. **Acciones**: los botones de crear, editar y eliminar no existen en el DOM para
   quien no puede usarlos.

Esto es experiencia de usuario. **La seguridad real está en el backend**, que vuelve a
verificar el rol en cada solicitud y responde `403`.

## Decisiones

**`fetch` y no axios.** El navegador ya lo trae. Lo que axios aporta (interceptores
para adjuntar el token y renovarlo) son unas pocas líneas en `api.js`.

**`db.js` conserva su interfaz.** Los componentes siguen llamando
`db.getProductos()` o `db.crearProducto()`. Cambió lo que hay detrás, no cómo se usa,
y por eso la migración tocó pocas líneas por pantalla.

**Proxy de Vite en vez de CORS para el uso normal.** Para el navegador, el frontend y
la API quedan en el mismo origen. La cookie `SameSite=Strict` viaja sin problemas. El
backend igual tiene CORS configurado para `localhost:5173`.

**Componentes en vez de marcado repetido** y **estado local primero, contexto solo
cuando se comparte**: decisiones de la entrega 2 que se mantienen.

**No se usa `alert()` ni `confirm()`.** Los avisos son toasts (`useNotificacion`) y
las confirmaciones, el componente `ModalConfirmacion`.

## Sobre el uso de Bootstrap

Bootstrap aporta la grilla, el sistema responsivo y los componentes con comportamiento
(menú desplegable, menú hamburguesa). Se carga desde npm en `main.jsx`, con el bundle
que incluye Popper.

La identidad visual de Botanik se define en `src/styles/estilos.css` sobrescribiendo
las variables CSS de Bootstrap.

## Pruebas

`npm test` levanta Karma, que abre Chrome sin ventana, ejecuta las pruebas de Jasmine y
genera el reporte de cobertura en `coverage/index.html`.

Además de los cinco tipos de la entrega 2 (renderizado de listas, renderizado
condicional, propiedades, estado y eventos), la entrega 3 agrega:

- `services/api.spec.jsx`: el cliente HTTP con `fetch` simulado. Arma bien las
  solicitudes, adjunta el JWT, interpreta los errores y **renueva el token al recibir
  un 401**.
- `services/permisos.spec.jsx`: la matriz de permisos del Anexo 1.
- `components/RutaProtegida.spec.jsx` y `components/AdminLayout.spec.jsx`: el
  vendedor no ve ni puede abrir las secciones que no le corresponden.

## Convención de mensajes de commit

Se utiliza [Conventional Commits](https://www.conventionalcommits.org/es/):

```
<tipo>(<área>): <qué se hizo>
```

| Tipo | Cuándo se usa |
|---|---|
| `feat` | Se agrega una funcionalidad nueva |
| `fix` | Se corrige un error |
| `style` | Cambios visuales o de formato, sin alterar comportamiento |
| `refactor` | Se reorganiza código sin cambiar lo que hace |
| `test` | Se agregan o corrigen pruebas |
| `docs` | Documentación |
| `chore` | Configuración, estructura, tareas de mantenimiento |

## Flujo de trabajo

La rama `main` se mantiene siempre funcional. El trabajo se realiza en ramas por
funcionalidad y se integra mediante Pull Request.

```
feat/nombre-de-la-funcionalidad
fix/descripcion-del-error
docs/tema
```
