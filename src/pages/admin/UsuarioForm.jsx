/**
 * Botanik — Crear y editar un usuario.
 *
 * Con RUN en la URL edita: primero pide el usuario a la API y despues dibuja
 * el formulario con sus datos; el RUN queda fijo. Sin RUN crea.
 *
 * La contrasena es obligatoria al crear y opcional al editar: si se deja en
 * blanco se conserva la actual. Nunca se muestra, porque el servidor solo
 * guarda su hash.
 *
 * Si la API rechaza algo que el navegador no puede saber (RUN o correo ya
 * registrados), responde con el campo y el mensaje aparece junto a ese input.
 */

import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { db } from "../../services/db.js";
import { Validaciones, validarFormulario } from "../../services/validaciones.js";
import { useCarga } from "../../services/useCarga.js";
import { useNotificacion } from "../../context/NotificacionContext.jsx";
import CampoTexto from "../../components/CampoTexto.jsx";
import EstadoCarga from "../../components/EstadoCarga.jsx";
import SelectRegionComuna from "../../components/SelectRegionComuna.jsx";
import { PERFILES } from "./utilidades.js";

const VACIO = {
  run: "",
  nombre: "",
  apellidos: "",
  correo: "",
  contrasena: "",
  fechaNacimiento: "",
  tipo: "cliente",
  region: "",
  comuna: "",
  direccion: ""
};

function reglas(editando) {
  return {
    run: Validaciones.run,
    nombre: Validaciones.nombre,
    apellidos: Validaciones.apellidos,
    correo: Validaciones.correo,
    contrasena: (valor) => (editando && String(valor).trim() === ""
      ? { valido: true, mensaje: "" }
      : Validaciones.contrasena(valor)),
    fechaNacimiento: Validaciones.fechaNacimiento,
    tipo: (valor) => Validaciones.seleccion(valor, "un perfil"),
    region: (valor) => Validaciones.seleccion(valor, "una region"),
    comuna: (valor) => Validaciones.seleccion(valor, "una comuna"),
    direccion: Validaciones.direccion
  };
}

export default function UsuarioForm() {
  const { run } = useParams();
  const editando = Boolean(run);
  const carga = useCarga(() => (editando ? db.obtenerUsuario(run) : Promise.resolve(null)), [run]);

  if (carga.error && carga.error.estado === 404) {
    return (
      <div className="bt-vacio">
        <h1 className="h4">No encontramos ese usuario</h1>
        <Link className="btn btn-primary" to="/admin/usuarios">Volver al listado</Link>
      </div>
    );
  }

  return (
    <EstadoCarga cargando={carga.cargando} error={carga.error} onReintentar={carga.recargar} texto="Cargando el usuario...">
      <FormularioUsuario existente={carga.datos} />
    </EstadoCarga>
  );
}

function FormularioUsuario({ existente }) {
  const editando = existente !== null;
  const navegar = useNavigate();
  const { notificar } = useNotificacion();

  const [valores, setValores] = useState(existente
    ? { ...VACIO, ...existente, contrasena: "", fechaNacimiento: existente.fechaNacimiento || "" }
    : VACIO);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  function cambiar(campo, valor) {
    setValores((actuales) => ({ ...actuales, [campo]: valor }));
  }

  async function guardar(evento) {
    evento.preventDefault();
    const encontrados = validarFormulario(valores, reglas(editando));
    setErrores(encontrados);

    if (Object.keys(encontrados).length > 0) {
      return;
    }

    const usuario = {
      ...valores,
      run: valores.run.trim().toUpperCase(),
      nombre: valores.nombre.trim(),
      apellidos: valores.apellidos.trim(),
      correo: valores.correo.trim().toLowerCase(),
      // Vacio al editar: no se envia y el servidor conserva la contrasena actual.
      contrasena: valores.contrasena === "" ? undefined : valores.contrasena,
      fechaNacimiento: valores.fechaNacimiento || null,
      direccion: valores.direccion.trim()
    };

    setGuardando(true);
    const respuesta = editando
      ? await db.actualizarUsuario(existente.run, usuario)
      : await db.crearUsuario(usuario);
    setGuardando(false);

    notificar(respuesta.mensaje, respuesta.ok ? "exito" : "error");

    if (respuesta.ok) {
      navegar("/admin/usuarios");
    } else {
      setErrores(respuesta.errores);
    }
  }

  return (
    <>
      <nav aria-label="Ruta de navegacion">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link to="/admin">Administracion</Link></li>
          <li className="breadcrumb-item"><Link to="/admin/usuarios">Usuarios</Link></li>
          <li className="breadcrumb-item active" aria-current="page">{editando ? "Editar" : "Nuevo"}</li>
        </ol>
      </nav>

      <div className="bt-admin-encabezado">
        <h1>{editando ? "Editar " + existente.nombre + " " + existente.apellidos : "Nuevo usuario"}</h1>
      </div>

      <form className="bt-admin-form" onSubmit={guardar} noValidate>
        <fieldset>
          <legend>Identificacion</legend>
          <div className="row">
            <div className="col-12 col-md-4">
              <CampoTexto id="run" label="RUN" value={valores.run} onChange={cambiar} error={errores.run} obligatorio readOnly={editando} maxLength="9" placeholder="19011022K" ayuda="Sin puntos ni guion" />
            </div>
            <div className="col-12 col-md-4">
              <CampoTexto id="nombre" label="Nombre" value={valores.nombre} onChange={cambiar} error={errores.nombre} obligatorio maxLength="50" />
            </div>
            <div className="col-12 col-md-4">
              <CampoTexto id="apellidos" label="Apellidos" value={valores.apellidos} onChange={cambiar} error={errores.apellidos} obligatorio maxLength="100" />
            </div>
          </div>
          <div className="row">
            <div className="col-12 col-md-6">
              <CampoTexto id="correo" label="Correo" type="email" value={valores.correo} onChange={cambiar} error={errores.correo} obligatorio maxLength="100" />
            </div>
            <div className="col-6 col-md-3">
              <CampoTexto id="fechaNacimiento" label="Fecha de nacimiento" type="date" value={valores.fechaNacimiento} onChange={cambiar} error={errores.fechaNacimiento} />
            </div>
            <div className="col-6 col-md-3 mb-3">
              <label className="form-label" htmlFor="tipo">Perfil<span className="bt-obligatorio" aria-hidden="true"> *</span></label>
              <select className="form-select" id="tipo" value={valores.tipo} onChange={(evento) => cambiar("tipo", evento.target.value)}>
                {PERFILES.map((item) => (
                  <option key={item.id} value={item.id}>{item.nombre}</option>
                ))}
              </select>
              {errores.tipo && <div className="invalid-feedback d-block">{errores.tipo}</div>}
            </div>
          </div>
          <div className="row">
            <div className="col-12 col-md-6">
              <CampoTexto id="contrasena" label="Contrasena" type="password" value={valores.contrasena} onChange={cambiar} error={errores.contrasena} obligatorio={!editando} maxLength="10" autoComplete="new-password"
                ayuda={editando ? "Dejala en blanco para mantener la actual." : "Entre 4 y 10 caracteres."} />
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend>Direccion</legend>
          <SelectRegionComuna region={valores.region} comuna={valores.comuna} onChange={cambiar} errores={errores} />
          <CampoTexto id="direccion" label="Direccion" value={valores.direccion} onChange={cambiar} error={errores.direccion} obligatorio maxLength="300" />
        </fieldset>

        <div className="bt-admin-acciones-form">
          <Link className="btn btn-outline-secondary" to="/admin/usuarios">Cancelar</Link>
          <button className="btn btn-primary" type="submit" disabled={guardando}>{editando ? "Guardar cambios" : "Crear usuario"}</button>
        </div>
      </form>
    </>
  );
}
