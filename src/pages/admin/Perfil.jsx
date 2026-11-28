/**
 * Botanik — Perfil del usuario que inicio sesion.
 *
 * Los datos ya estan en la sesion: la API los entrego al iniciar sesion. El
 * RUN, el correo y el perfil no se cambian aca: se ven, pero los edita un
 * administrador desde el mantenedor de usuarios.
 *
 * Se guarda con PUT /api/v1/usuarios/{run}. El backend lo permite porque el
 * RUN de la URL coincide con el del token (regla "administrador o el propio
 * usuario"), y aunque se enviara otro perfil, no deja que nadie se cambie el
 * suyo.
 */

import { useState } from "react";
import { db } from "../../services/db.js";
import { Validaciones, validarFormulario } from "../../services/validaciones.js";
import { useSesion } from "../../context/SesionContext.jsx";
import { useNotificacion } from "../../context/NotificacionContext.jsx";
import CampoTexto from "../../components/CampoTexto.jsx";
import SelectRegionComuna from "../../components/SelectRegionComuna.jsx";

const REGLAS = {
  nombre: Validaciones.nombre,
  apellidos: Validaciones.apellidos,
  region: (valor) => Validaciones.seleccion(valor, "una region"),
  comuna: (valor) => Validaciones.seleccion(valor, "una comuna"),
  direccion: Validaciones.direccion
};

export default function Perfil() {
  const { usuario: sesion, actualizarDatos } = useSesion();
  const { notificar } = useNotificacion();

  const [valores, setValores] = useState({
    nombre: sesion.nombre || "",
    apellidos: sesion.apellidos || "",
    region: sesion.region || "",
    comuna: sesion.comuna || "",
    direccion: sesion.direccion || ""
  });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  function cambiar(campo, valor) {
    setValores((actuales) => ({ ...actuales, [campo]: valor }));
  }

  async function guardar(evento) {
    evento.preventDefault();
    const encontrados = validarFormulario(valores, REGLAS);
    setErrores(encontrados);

    if (Object.keys(encontrados).length > 0) {
      return;
    }

    setGuardando(true);
    const respuesta = await db.actualizarUsuario(sesion.run, { ...sesion, ...valores });
    setGuardando(false);
    notificar(respuesta.mensaje, respuesta.ok ? "exito" : "error");

    if (respuesta.ok) {
      // El nombre tambien se muestra en el menu: se actualiza la sesion.
      actualizarDatos(respuesta.dato);
    } else {
      setErrores(respuesta.errores);
    }
  }

  return (
    <>
      <div className="bt-admin-encabezado">
        <div>
          <h1>Mi perfil</h1>
          <p className="text-body-secondary mb-0">
            {sesion.correo} &middot; RUN {sesion.run} &middot; <span className={"bt-perfil bt-perfil-" + sesion.tipo}>{sesion.tipo}</span>
          </p>
        </div>
      </div>

      <form className="bt-admin-form" onSubmit={guardar} noValidate>
        <div className="row">
          <div className="col-12 col-md-6">
            <CampoTexto id="nombre" label="Nombre" value={valores.nombre} onChange={cambiar} error={errores.nombre} obligatorio maxLength="50" />
          </div>
          <div className="col-12 col-md-6">
            <CampoTexto id="apellidos" label="Apellidos" value={valores.apellidos} onChange={cambiar} error={errores.apellidos} obligatorio maxLength="100" />
          </div>
        </div>
        <SelectRegionComuna region={valores.region} comuna={valores.comuna} onChange={cambiar} errores={errores} />
        <CampoTexto id="direccion" label="Direccion" value={valores.direccion} onChange={cambiar} error={errores.direccion} obligatorio maxLength="300" />

        <div className="bt-admin-acciones-form">
          <button className="btn btn-primary" type="submit" disabled={guardando}>{guardando ? "Guardando..." : "Guardar cambios"}</button>
        </div>
      </form>
    </>
  );
}
