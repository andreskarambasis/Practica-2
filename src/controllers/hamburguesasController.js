// Nombres: Andrés Karambasis · Rodrigo Nistál

/*
  src/controllers/hamburguesasController.js

  Cada función recibe (req, res), decide el código de estado y responde.
  No toca el array directamente: todo pasa por ../data/store.
  La validación vive en ../validators.
*/

const store = require("../data/store");
const {
  validateHamburguesa,
  validateQuery,
  CATEGORIAS,
} = require("../validators/hamburguesaValidator");

// Convierte el :id de la URL en número. Si no es un entero positivo
// ("abc", "1.5", "-3") devuelve null y la ruta responde 404: un id con
// esa forma nunca puede existir.
function leerId(req) {
  return /^\d+$/.test(req.params.id) ? Number(req.params.id) : null;
}

function noEncontrada(res) {
  return res.status(404).json({ error: "Hamburguesa no encontrada." });
}

// GET /hamburguesas
function listHamburguesas(req, res) {
  const { errors, value } = validateQuery(req.query);
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }
  res.json(store.findAll(value));
}

// GET /hamburguesas/stats — se calcula en cada petición, no se guarda.
function getStats(req, res) {
  const todas = store.findAll();

  const porCategoria = {};
  for (const categoria of CATEGORIAS) {
    porCategoria[categoria] = 0;
  }

  let sumaPrecios = 0;
  let vegetarianas = 0;

  for (const h of todas) {
    sumaPrecios += h.precio;
    if (h.vegetariana) vegetarianas++;
    porCategoria[h.categoria]++;
  }

  res.json({
    total: todas.length,
    vegetarianas,
    // Con la carta vacía no existe una media: se devuelve null en vez de NaN.
    precioMedio: todas.length > 0 ? Math.round((sumaPrecios / todas.length) * 100) / 100 : null,
    porCategoria,
  });
}

// GET /hamburguesas/:id
function getHamburguesa(req, res) {
  const id = leerId(req);
  const hamburguesa = id === null ? null : store.findById(id);
  if (!hamburguesa) return noEncontrada(res);
  res.json(hamburguesa);
}

// POST /hamburguesas — validación completa
function createHamburguesa(req, res) {
  const { errors, value } = validateHamburguesa(req.body, { partial: false });
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }
  const nueva = store.create(value);
  res.status(201).location(`/hamburguesas/${nueva.id}`).json(nueva);
}

// PUT /hamburguesas/:id — sustituye entera, validación completa
function replaceHamburguesa(req, res) {
  const id = leerId(req);
  if (id === null || !store.findById(id)) return noEncontrada(res);

  const { errors, value } = validateHamburguesa(req.body, { partial: false });
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }
  res.json(store.replace(id, value));
}

// PATCH /hamburguesas/:id — solo los campos recibidos, validación parcial
function patchHamburguesa(req, res) {
  const id = leerId(req);
  if (id === null || !store.findById(id)) return noEncontrada(res);

  const { errors, value } = validateHamburguesa(req.body, { partial: true });
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }
  res.json(store.update(id, value));
}

// DELETE /hamburguesas/:id — 204 sin cuerpo
function deleteHamburguesa(req, res) {
  const id = leerId(req);
  if (id === null || !store.remove(id)) return noEncontrada(res);
  res.status(204).end();
}

module.exports = {
  listHamburguesas,
  getStats,
  getHamburguesa,
  createHamburguesa,
  replaceHamburguesa,
  patchHamburguesa,
  deleteHamburguesa,
};
