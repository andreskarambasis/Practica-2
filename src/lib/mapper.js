// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Traduce una fila de PostgreSQL al formato del contrato HTTP. Así el
  cliente sigue viendo los mismos nombres que en P1 aunque las columnas
  se llamen distinto.

  La columna owner_id pasa a llamarse propietarioId. El precio llega de
  PostgreSQL como texto y se convierte en número. La columna created_at
  no se envía al cliente. El resto de campos se llaman igual.
*/

function filaAHamburguesa(fila) {
  return {
    id: fila.id,
    nombre: fila.nombre,
    precio: Number(fila.precio),
    vegetariana: fila.vegetariana,
    categoria: fila.categoria,
    propietarioId: fila.owner_id,
  };
}

module.exports = { filaAHamburguesa };
