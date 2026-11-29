// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Una hamburguesa.
  El id sale de la URL. Como es una dependencia de useFetch, si cambia el
  id de la ruta se vuelve a consultar la API.
  Editar y Eliminar se muestran con sesión. Si la hamburguesa no es tuya
  y no eres admin, la API responde 403 y se muestra el mensaje.
*/

import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { deleteHamburguesa, getHamburguesa, mensajeError } from "../api";
import { useAuth } from "../AuthContext";
import { useFetch } from "../hooks/useFetch";

const CATEGORIAS = { clasica: "Clásica", pollo: "Pollo", vegetal: "Vegetal", especial: "Especial" };
const formatoPrecio = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });

export default function DetallePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const { data, loading, error, reload } = useFetch(() => getHamburguesa(id), [id]);
  const [errorBorrar, setErrorBorrar] = useState(null);

  async function eliminar() {
    if (!window.confirm(`¿Seguro que quieres eliminar «${data.nombre}»?`)) return;
    try {
      await deleteHamburguesa(id);
      navigate("/");
    } catch (err) {
      setErrorBorrar(mensajeError(err));
    }
  }

  return (
    <section>
      <Link to="/" className="volver">← Volver a la carta</Link>

      {loading && <p className="estado estado-carga" role="status">Cargando…</p>}

      {error && (
        <div className="estado estado-error" role="alert">
          <p>{error}</p>
          <button type="button" className="boton" onClick={reload}>Reintentar</button>
        </div>
      )}

      {data && !loading && !error && (
        <article className="detalle">
          <h2>{data.nombre}</h2>
          <dl>
            <dt>Precio</dt>
            <dd>{formatoPrecio.format(data.precio)}</dd>
            <dt>Categoría</dt>
            <dd>{CATEGORIAS[data.categoria]}</dd>
            <dt>Vegetariana</dt>
            <dd>{data.vegetariana ? "Sí" : "No"}</dd>
            <dt>Propietario</dt>
            <dd>Usuario {data.propietarioId}</dd>
          </dl>

          {errorBorrar && <p className="estado estado-error" role="alert">{errorBorrar}</p>}

          {isLoggedIn && (
            <p className="acciones-formulario">
              <Link to={`/hamburguesas/${id}/editar`} className="boton">Editar</Link>
              <button type="button" className="boton-peligro" onClick={eliminar}>Eliminar</button>
            </p>
          )}
        </article>
      )}
    </section>
  );
}
