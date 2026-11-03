// Nombres: Andrés Karambasis · Rodrigo Nistál

/*
  src/routes/hamburguesas.js — router ligero

  Solo une cada verbo + ruta con su función del controlador.
  Se monta en app.js bajo "/hamburguesas", así que aquí "/" significa
  "/hamburguesas" y "/:id" significa "/hamburguesas/:id".
*/

const express = require("express");
const {
  listHamburguesas,
  getStats,
  getHamburguesa,
  createHamburguesa,
  replaceHamburguesa,
  patchHamburguesa,
  deleteHamburguesa,
} = require("../controllers/hamburguesasController");

const router = express.Router();

router.get("/", listHamburguesas);
router.post("/", createHamburguesa);

// /stats va ANTES que /:id. Express prueba las rutas en orden: si /:id
// estuviera primero, "stats" se tomaría como un id y respondería 404.
router.get("/stats", getStats);

router.get("/:id", getHamburguesa);
router.put("/:id", replaceHamburguesa);
router.patch("/:id", patchHamburguesa);
router.delete("/:id", deleteHamburguesa);

module.exports = router;
