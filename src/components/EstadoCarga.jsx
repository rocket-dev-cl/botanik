/**
 * Botanik — Estado de una carga de datos.
 *
 * Mientras llega la respuesta muestra un indicador; si falla, el mensaje del
 * servidor y un boton para reintentar. Si no hay nada pendiente, dibuja el
 * contenido. Asi cada pantalla no repite estos tres casos.
 */

export default function EstadoCarga({ cargando, error, onReintentar, texto = "Cargando...", children }) {
  if (cargando) {
    return (
      <div className="bt-cargando" role="status">
        <span className="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
        {texto}
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-danger d-flex flex-wrap align-items-center gap-2" role="alert">
        <span>{error.mensaje || error.message}</span>
        {onReintentar && (
          <button className="btn btn-outline-danger btn-sm ms-auto" type="button" onClick={onReintentar}>Reintentar</button>
        )}
      </div>
    );
  }

  return children;
}
