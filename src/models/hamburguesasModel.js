// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Acceso a la tabla hamburguesas.

  Recibe la conexión db, que se puede inyectar, y devuelve las operaciones.
  Todos los valores van como parámetros numerados, nunca se pegan en el
  texto del SQL, así que no hay inyección SQL. Lo único que se escribe
  dentro del SQL es la columna de ordenación, y sale de una lista cerrada,
  nunca del texto del cliente. Las filas salen ya convertidas al formato
  del contrato con el mapper.
*/

const { filaAHamburguesa } = require("../lib/mapper");

const COLUMNAS = "id, nombre, precio, vegetariana, categoria, owner_id";

// Lista blanca de columnas para ordenar. LOWER ordena el texto sin
// distinguir mayúsculas, como en P1.
const COLUMNAS_ORDEN = {
  id: "id",
  nombre: "LOWER(nombre)",
  precio: "precio",
  categoria: "categoria",
};

// Construye el WHERE a partir de los filtros. Devuelve el texto y sus valores.
function construirWhere({ search, vegetariana, categoria, ownerId }) {
  const condiciones = [];
  const valores = [];

  if (search !== undefined) {
    valores.push(`%${search}%`);
    condiciones.push(`nombre ILIKE $${valores.length}`);
  }
  if (vegetariana !== undefined) {
    valores.push(vegetariana);
    condiciones.push(`vegetariana = $${valores.length}`);
  }
  if (categoria !== undefined) {
    valores.push(categoria);
    condiciones.push(`categoria = $${valores.length}`);
  }
  if (ownerId !== undefined) {
    valores.push(ownerId);
    condiciones.push(`owner_id = $${valores.length}`);
  }

  const texto = condiciones.length > 0 ? `WHERE ${condiciones.join(" AND ")}` : "";
  return { texto, valores };
}

function createHamburguesasModel(db) {
  // Una página de resultados y el total del conjunto filtrado, antes de paginar.
  async function findPage(filtros = {}) {
    const { page = 1, limit = 10, sort = "id", order = "asc" } = filtros;
    const where = construirWhere(filtros);

    const conteo = await db.query(`SELECT COUNT(*) AS total FROM hamburguesas ${where.texto}`, where.valores);

    const columna = COLUMNAS_ORDEN[sort] ?? "id";
    const sentido = order === "desc" ? "DESC" : "ASC";
    const n = where.valores.length;
    const { rows } = await db.query(
      `SELECT ${COLUMNAS} FROM hamburguesas ${where.texto}
        ORDER BY ${columna} ${sentido}, id ASC
        LIMIT $${n + 1} OFFSET $${n + 2}`,
      [...where.valores, limit, (page - 1) * limit]
    );

    return { total: Number(conteo.rows[0].total), items: rows.map(filaAHamburguesa) };
  }

  return {
    findPage,

    // Consulta paginada por propietario: el mismo findPage con un filtro más.
    async findByOwner(ownerId, { page = 1, limit = 10 } = {}) {
      return findPage({ ownerId, page, limit });
    },

    async findById(id) {
      const { rows } = await db.query(`SELECT ${COLUMNAS} FROM hamburguesas WHERE id = $1`, [id]);
      return rows[0] ? filaAHamburguesa(rows[0]) : null;
    },

    async create({ nombre, precio, vegetariana, categoria }, ownerId) {
      const { rows } = await db.query(
        `INSERT INTO hamburguesas (nombre, precio, vegetariana, categoria, owner_id)
         VALUES ($1, $2, $3, $4, $5) RETURNING ${COLUMNAS}`,
        [nombre, precio, vegetariana, categoria, ownerId]
      );
      return filaAHamburguesa(rows[0]);
    },

    // Sirve para PUT, que trae los 4 campos, y para PATCH, que trae algunos.
    // COALESCE conserva el valor actual de lo que no se envía.
    async update(id, cambios) {
      const { rows } = await db.query(
        `UPDATE hamburguesas
            SET nombre = COALESCE($2, nombre),
                precio = COALESCE($3, precio),
                vegetariana = COALESCE($4, vegetariana),
                categoria = COALESCE($5, categoria)
          WHERE id = $1
          RETURNING ${COLUMNAS}`,
        [id, cambios.nombre ?? null, cambios.precio ?? null, cambios.vegetariana ?? null, cambios.categoria ?? null]
      );
      return rows[0] ? filaAHamburguesa(rows[0]) : null;
    },

    async remove(id) {
      const resultado = await db.query("DELETE FROM hamburguesas WHERE id = $1", [id]);
      return resultado.rowCount > 0;
    },

    // Consulta agregada propia: el resumen de /stats lo calcula PostgreSQL.
    async stats() {
      const totales = await db.query(
        `SELECT COUNT(*) AS total,
                COUNT(*) FILTER (WHERE vegetariana) AS vegetarianas,
                ROUND(AVG(precio), 2) AS precio_medio
           FROM hamburguesas`
      );
      const grupos = await db.query("SELECT categoria, COUNT(*) AS n FROM hamburguesas GROUP BY categoria");

      const porCategoria = { clasica: 0, pollo: 0, vegetal: 0, especial: 0 };
      for (const g of grupos.rows) porCategoria[g.categoria] = Number(g.n);

      const t = totales.rows[0];
      return {
        total: Number(t.total),
        vegetarianas: Number(t.vegetarianas),
        precioMedio: t.precio_medio === null ? null : Number(t.precio_medio),
        porCategoria,
      };
    },
  };
}

module.exports = { createHamburguesasModel };
