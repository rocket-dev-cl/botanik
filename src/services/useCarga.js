/**
 * Botanik — Hook para cargar datos de la API en un componente.
 *
 * Devuelve { datos, cargando, error, recargar, setDatos }. La funcion de carga
 * se ejecuta al montar el componente y cada vez que cambian las dependencias.
 *
 * La marca "vigente" evita un error clasico: si el usuario cambia de pantalla
 * antes de que llegue la respuesta, o si llegan dos respuestas en desorden, la
 * vieja se descarta y no pisa el estado.
 */

import { useCallback, useEffect, useState } from "react";

export function useCarga(cargar, dependencias = []) {
  const [estado, setEstado] = useState({ datos: null, cargando: true, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let vigente = true;
    setEstado((actual) => ({ ...actual, cargando: true, error: null }));

    cargar()
      .then((datos) => {
        if (vigente) {
          setEstado({ datos, cargando: false, error: null });
        }
      })
      .catch((error) => {
        if (vigente) {
          setEstado({ datos: null, cargando: false, error });
        }
      });

    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencias, version]);

  const recargar = useCallback(() => setVersion((valor) => valor + 1), []);
  const setDatos = useCallback((datos) => setEstado((actual) => ({ ...actual, datos })), []);

  return { ...estado, recargar, setDatos };
}
