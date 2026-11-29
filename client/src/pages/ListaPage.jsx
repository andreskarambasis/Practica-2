// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  La carta con búsqueda, filtros y paginación.

  Los filtros no se aplican en el navegador. Se envían a la API como
  parámetros de la URL y PostgreSQL devuelve solo la página pedida y el
  total. Con el total se calcula el número de páginas.
*/

import { useState } from "react";
import { deleteHamburguesa, getHamburguesas, mensajeError } from "../api";
import { useAuth } from "../AuthContext";
import { useFetch } from "../hooks/useFetch";
import ListaHamburguesas from "../components/ListaHamburguesas";

const LIMITE = 10;
const FILTROS_INICIALES = { search: "", categoria: "", vegetariana: "", sort: "id", order: "asc" };

export default function ListaPage() {
  const { isLoggedIn } = useAuth();
  const [borrador, setBorrador] = useState(FILTROS_INICIALES); // lo que se escribe
  const [filtros, setFiltros] = useState(FILTROS_INICIALES); // lo que se envía
  const [page, setPage] = useState(1);
  const [errorBorrar, setErrorBorrar] = useState(null);

  // Solo se envían los filtros con valor.
  const params = { page, limit: LIMITE, sort: filtros.sort, order: filtros.order };
  if (filtros.search.trim()) params.search = filtros.search.trim();
  if (filtros.categoria) params.categoria = filtros.categoria;
  if (filtros.vegetariana) params.vegetariana = filtros.vegetariana;

  const { data, loading, error, reload } = useFetch(() => getHamburguesas(params), [JSON.stringify(params)]);

  const totalPaginas = data ? Math.max(1, Math.ceil(data.total / LIMITE)) : 1;

  function cambiar(evento) {
    setBorrador({ ...borrador, [evento.target.name]: evento.target.value });
  }

  function aplicar(evento) {
    evento.preventDefault();
    setFiltros(borrador);
    setPage(1); // con otros filtros se vuelve a la primera página
  }

  async function eliminar(id) {
    setErrorBorrar(null);
    try {
      await deleteHamburguesa(id);
      // Si era la última de la página, se retrocede una página.
      if (data.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      setErrorBorrar(mensajeError(err));
    }
  }

  return (
    <section>
      <h2>La carta</h2>

      <form className="filtros" onSubmit={aplicar} role="search">
        <p className="campo buscador">
          <label htmlFor="search">Buscar por nombre</label>
          <input type="search" id="search" name="search" value={borrador.search} onChange={cambiar} />
        </p>
        <p className="campo">
          <label htmlFor="categoria">Categoría</label>
          <select id="categoria" name="categoria" value={borrador.categoria} onChange={cambiar}>
            <option value="">Todas</option>
            <option value="clasica">Clásica</option>
            <option value="pollo">Pollo</option>
            <option value="vegetal">Vegetal</option>
            <option value="especial">Especial</option>
          </select>
        </p>
        <p className="campo">
          <label htmlFor="vegetariana">Vegetariana</label>
          <select id="vegetariana" name="vegetariana" value={borrador.vegetariana} onChange={cambiar}>
            <option value="">Todas</option>
            <option value="true">Sí</option>
            <option value="false">No</option>
          </select>
        </p>
        <p className="campo">
          <label htmlFor="sort">Ordenar por</label>
          <select id="sort" name="sort" value={borrador.sort} onChange={cambiar}>
            <option value="id">Orden de alta</option>
            <option value="nombre">Nombre</option>
            <option value="precio">Precio</option>
            <option value="categoria">Categoría</option>
          </select>
        </p>
        <p className="campo">
          <label htmlFor="order">Sentido</label>
          <select id="order" name="order" value={borrador.order} onChange={cambiar}>
            <option value="asc">Ascendente</option>
            <option value="desc">Descendente</option>
          </select>
        </p>
        <p className="enviar-filtros">
          <button type="submit">Buscar</button>
        </p>
      </form>

      {errorBorrar && <p className="estado estado-error" role="alert">{errorBorrar}</p>}

      {data && !loading && !error && data.total > 0 && (
        <p className="resumen-lista">{data.total} hamburguesas encontradas</p>
      )}

      <ListaHamburguesas
        items={data?.items}
        loading={loading}
        error={error}
        onReload={reload}
        puedeModificar={() => isLoggedIn}
        onEliminar={eliminar}
      />

      {data && data.total > 0 && (
        <nav className="paginacion" aria-label="Paginación">
          <button type="button" className="boton-secundario" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>
            Anterior
          </button>
          <p>Página {page} de {totalPaginas}</p>
          <button type="button" className="boton-secundario" disabled={page >= totalPaginas || loading} onClick={() => setPage(page + 1)}>
            Siguiente
          </button>
        </nav>
      )}
    </section>
  );
}
