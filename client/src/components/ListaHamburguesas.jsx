// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Tabla de la carta.

  Propuesta generada por el agente UX/UI y revisada al integrarla. Se
  añadió el contenedor de la tabla y se quitó el recuento del caption,
  que contaba solo la página. Detalles en la carpeta AI.
*/

import { Link } from "react-router";

// Formateador creado una sola vez, no en cada render.
const formatoPrecio = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
});

const ETIQUETAS_CATEGORIA = {
  clasica: "Clásica",
  pollo: "Pollo",
  vegetal: "Vegetal",
  especial: "Especial",
};

function etiquetaCategoria(categoria) {
  return ETIQUETAS_CATEGORIA[categoria] ?? categoria;
}

export default function ListaHamburguesas({
  items = [],
  loading = false,
  error = null,
  onReload,
  puedeModificar = () => false,
  onEliminar,
}) {
  // 1. Carga
  if (loading) {
    return (
      <div className="estado estado-carga" role="status" aria-live="polite">
        <p>Cargando la carta de hamburguesas…</p>
      </div>
    );
  }

  // 2. Error
  if (error) {
    return (
      <div className="estado estado-error" role="alert">
        <p>No se pudo cargar la carta: {error}</p>
        <button type="button" className="boton" onClick={onReload}>
          Reintentar
        </button>
      </div>
    );
  }

  // 3. Vacío
  if (!items || items.length === 0) {
    return (
      <div className="estado estado-vacio" role="status">
        <p>No hay hamburguesas que coincidan</p>
      </div>
    );
  }

  function manejarEliminar(item) {
    const confirmado = window.confirm(
      `¿Seguro que quieres eliminar «${item.nombre}»? Esta acción no se puede deshacer.`
    );
    if (confirmado) onEliminar?.(item.id);
  }

  // 4. Éxito
  return (
    <div className="tabla-contenedor">
    <table className="tabla">
      <caption>Carta de hamburguesas</caption>
      <thead>
        <tr>
          <th scope="col">Nombre</th>
          <th scope="col" className="columna-numero">
            Precio
          </th>
          <th scope="col">Vegetariana</th>
          <th scope="col">Categoría</th>
          <th scope="col">Acciones</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => {
          const editable = puedeModificar(item);
          return (
            <tr key={item.id}>
              <th scope="row" data-label="Nombre">
                <Link to={`/hamburguesas/${item.id}`}>{item.nombre}</Link>
              </th>
              <td data-label="Precio" className="columna-numero">
                {formatoPrecio.format(item.precio)}
              </td>
              <td data-label="Vegetariana">{item.vegetariana ? "Sí" : "No"}</td>
              <td data-label="Categoría">{etiquetaCategoria(item.categoria)}</td>
              <td data-label="Acciones">
                {editable ? (
                  <div className="acciones">
                    <Link
                      to={`/hamburguesas/${item.id}/editar`}
                      className="boton"
                    >
                      Editar<span className="sr-only"> {item.nombre}</span>
                    </Link>
                    <button
                      type="button"
                      className="boton boton-peligro"
                      onClick={() => manejarEliminar(item)}
                    >
                      Eliminar<span className="sr-only"> {item.nombre}</span>
                    </button>
                  </div>
                ) : (
                  <span className="sin-acciones">
                    <span aria-hidden="true">—</span>
                    <span className="sr-only">Sin acciones disponibles</span>
                  </span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
    </div>
  );
}
