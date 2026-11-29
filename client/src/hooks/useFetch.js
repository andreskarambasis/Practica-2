// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Hook reutilizable para pedir datos.

  Recibe una función que devuelve una promesa y la lista de dependencias.
  Cuando cambia una dependencia (por ejemplo, el id de la ruta o la
  página) vuelve a pedir los datos.

  Devuelve los datos, si está cargando, el error y una función para recargar.
  Se usa en ListaPage, DetallePage y FormularioPage.
*/

import { useCallback, useEffect, useState } from "react";
import { mensajeError } from "../api";

export function useFetch(pedir, dependencias) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await pedir());
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setLoading(false);
    }
  }, dependencias);

  // El efecto no es async: llama a la función async load.
  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}
