// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  src/controllers/hamburguesasController.js

  Cada función decide el código de estado y responde. Los datos se leen y
  se escriben a través del modelo. La validación ya la ha hecho el
  middleware validate, así que aquí se usan los datos de req.validated.

  Son funciones async: Express 5 pasa solo al manejador de errores
  cualquier error de una función async, sin try/catch.
*/

const { hamburguesas } = require("../models");

const ID_MAX = 2147483647; // máximo de un INT en PostgreSQL

function leerId(req) {
  if (!/^\d+$/.test(req.params.id)) return null;
  const id = Number(req.params.id);
  return id <= ID_MAX ? id : null;
}

function noEncontrada(res) {
  return res.status(404).json({ error: "Hamburguesa no encontrada." });
}

// Comprueba que existe (404) y que el usuario puede modificarla (403).
// Devuelve la hamburguesa, o null si ya ha respondido.
async function cargarParaModificar(req, res) {
  const id = leerId(req);
  const hamburguesa = id === null ? null : await hamburguesas.findById(id);
  if (!hamburguesa) {
    noEncontrada(res);
    return null;
  }
  const esDueno = hamburguesa.propietarioId === req.user.sub;
  if (!esDueno && req.user.role !== "admin") {
    res.status(403).json({ error: "Solo puedes modificar tus propias hamburguesas." });
    return null;
  }
  return hamburguesa;
}

async function listHamburguesas(req, res) {
  const { page, limit } = req.validated;
  const { total, items } = await hamburguesas.findPage(req.validated);
  res.json({ page, limit, total, items });
}

async function getStats(req, res) {
  res.json(await hamburguesas.stats());
}

async function getHamburguesa(req, res) {
  const id = leerId(req);
  const hamburguesa = id === null ? null : await hamburguesas.findById(id);
  if (!hamburguesa) return noEncontrada(res);
  res.json(hamburguesa);
}

async function createHamburguesa(req, res) {
  // El propietario sale del token, nunca del cuerpo.
  const nueva = await hamburguesas.create(req.validated, req.user.sub);
  res.status(201).location(`/hamburguesas/${nueva.id}`).json(nueva);
}

// PUT y PATCH hacen lo mismo. La diferencia, todos los campos o solo
// algunos, ya la ha marcado el esquema Zod de cada ruta.
async function updateHamburguesa(req, res) {
  const actual = await cargarParaModificar(req, res);
  if (!actual) return;
  res.json(await hamburguesas.update(actual.id, req.validated));
}

async function deleteHamburguesa(req, res) {
  const actual = await cargarParaModificar(req, res);
  if (!actual) return;
  await hamburguesas.remove(actual.id);
  res.status(204).end();
}

module.exports = {
  listHamburguesas,
  getStats,
  getHamburguesa,
  createHamburguesa,
  updateHamburguesa,
  deleteHamburguesa,
};
