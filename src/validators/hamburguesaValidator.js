// Nombres: Andrés Karambasis · Rodrigo Nistál

/*
  src/validators/hamburguesaValidator.js

  Dos validadores:
    - validateHamburguesa(body, { partial }) -> cuerpo de POST, PUT y PATCH
    - validateQuery(query)                   -> parámetros de GET /hamburguesas

  Los dos devuelven { errors, value }:
    errors -> array con TODAS las incidencias [{ field, message }]
    value  -> datos limpios, solo con los campos conocidos
*/

const CATEGORIAS = ["clasica", "pollo", "vegetal", "especial"];
const PRECIO_MIN = 1;
const PRECIO_MAX = 50;
const NOMBRE_MIN = 2;
const NOMBRE_MAX = 60;

const CAMPOS_ORDENABLES = ["id", "nombre", "precio", "categoria"];
const LIMIT_MAX = 100;

// ---------------------------------------------------------------------
// Cuerpo de la petición
// ---------------------------------------------------------------------
// partial = false (POST y PUT): los cuatro campos son obligatorios.
// partial = true  (PATCH): solo se validan los campos que llegan, pero
//                          tiene que llegar al menos uno.
function validateHamburguesa(body, { partial = false } = {}) {
  const errors = [];
  const value = {};

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    errors.push({ field: "body", message: "El cuerpo debe ser un objeto JSON." });
    return { errors, value };
  }

  // nombre: texto obligatorio
  if (body.nombre === undefined) {
    if (!partial) errors.push({ field: "nombre", message: "El nombre es obligatorio." });
  } else if (typeof body.nombre !== "string") {
    errors.push({ field: "nombre", message: "El nombre debe ser texto." });
  } else {
    const nombre = body.nombre.trim();
    if (nombre.length < NOMBRE_MIN || nombre.length > NOMBRE_MAX) {
      errors.push({
        field: "nombre",
        message: `El nombre debe tener entre ${NOMBRE_MIN} y ${NOMBRE_MAX} caracteres.`,
      });
    } else {
      value.nombre = nombre;
    }
  }

  // precio: número con rango
  if (body.precio === undefined) {
    if (!partial) errors.push({ field: "precio", message: "El precio es obligatorio." });
  } else if (typeof body.precio !== "number" || !Number.isFinite(body.precio)) {
    errors.push({ field: "precio", message: "El precio debe ser un número." });
  } else if (body.precio < PRECIO_MIN || body.precio > PRECIO_MAX) {
    errors.push({
      field: "precio",
      message: `El precio debe estar entre ${PRECIO_MIN} y ${PRECIO_MAX} €.`,
    });
  } else {
    value.precio = body.precio;
  }

  // vegetariana: booleano
  if (body.vegetariana === undefined) {
    if (!partial) errors.push({ field: "vegetariana", message: "Indica si es vegetariana." });
  } else if (typeof body.vegetariana !== "boolean") {
    errors.push({ field: "vegetariana", message: "Vegetariana debe ser true o false." });
  } else {
    value.vegetariana = body.vegetariana;
  }

  // categoria: valor cerrado
  if (body.categoria === undefined) {
    if (!partial) errors.push({ field: "categoria", message: "La categoría es obligatoria." });
  } else if (!CATEGORIAS.includes(body.categoria)) {
    errors.push({
      field: "categoria",
      message: `La categoría debe ser una de: ${CATEGORIAS.join(", ")}.`,
    });
  } else {
    value.categoria = body.categoria;
  }

  // Un PATCH sin ningún campo conocido no tiene nada que actualizar.
  // (Si ya hay errores, el problema es otro y no se añade este.)
  if (partial && errors.length === 0 && Object.keys(value).length === 0) {
    errors.push({
      field: "body",
      message: "Envía al menos un campo: nombre, precio, vegetariana o categoria.",
    });
  }

  // Cualquier otro campo (incluido "id") simplemente no se copia a value,
  // así que nunca llega a guardarse.
  return { errors, value };
}

// ---------------------------------------------------------------------
// Parámetros de consulta de GET /hamburguesas
// ---------------------------------------------------------------------
// Política: un parámetro desconocido o mal formado responde 400.
const PARAMETROS = ["search", "vegetariana", "categoria", "sort", "order", "limit", "offset"];

function esEnteroNoNegativo(texto) {
  return /^\d+$/.test(texto);
}

function validateQuery(query) {
  const errors = [];
  const value = {};

  // Primera pasada: nombres desconocidos y parámetros repetidos.
  // Los parámetros válidos y no repetidos se guardan en "q" para la
  // segunda pasada. No se corta aquí: la respuesta tiene que incluir
  // TODAS las incidencias, también las de los demás parámetros.
  const q = {};
  for (const nombre of Object.keys(query)) {
    if (!PARAMETROS.includes(nombre)) {
      errors.push({ field: nombre, message: `Parámetro desconocido. Permitidos: ${PARAMETROS.join(", ")}.` });
    } else if (typeof query[nombre] !== "string") {
      // ?search=a&search=b llega como array: se considera mal formado.
      errors.push({ field: nombre, message: "Este parámetro solo puede aparecer una vez." });
    } else {
      q[nombre] = query[nombre];
    }
  }

  // Segunda pasada: el valor de cada parámetro conocido.
  if (q.search !== undefined) {
    value.search = q.search;
  }

  if (q.vegetariana !== undefined) {
    if (q.vegetariana === "true") value.vegetariana = true;
    else if (q.vegetariana === "false") value.vegetariana = false;
    else errors.push({ field: "vegetariana", message: "Debe ser true o false." });
  }

  if (q.categoria !== undefined) {
    if (CATEGORIAS.includes(q.categoria)) value.categoria = q.categoria;
    else errors.push({ field: "categoria", message: `Debe ser una de: ${CATEGORIAS.join(", ")}.` });
  }

  if (q.sort !== undefined) {
    if (CAMPOS_ORDENABLES.includes(q.sort)) value.sort = q.sort;
    else errors.push({ field: "sort", message: `Debe ser uno de: ${CAMPOS_ORDENABLES.join(", ")}.` });
  }

  if (q.order !== undefined) {
    if (q.order === "asc" || q.order === "desc") value.order = q.order;
    else errors.push({ field: "order", message: "Debe ser asc o desc." });
  }

  if (q.limit !== undefined) {
    const limit = Number(q.limit);
    if (esEnteroNoNegativo(q.limit) && limit >= 1 && limit <= LIMIT_MAX) value.limit = limit;
    else errors.push({ field: "limit", message: `Debe ser un entero entre 1 y ${LIMIT_MAX}.` });
  }

  if (q.offset !== undefined) {
    if (esEnteroNoNegativo(q.offset)) value.offset = Number(q.offset);
    else errors.push({ field: "offset", message: "Debe ser un entero mayor o igual que 0." });
  }

  return { errors, value };
}

module.exports = { validateHamburguesa, validateQuery, CATEGORIAS };
