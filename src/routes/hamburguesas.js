// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Une cada método y ruta con sus middleware y su función del controlador.

  Las lecturas son públicas. En las escrituras va primero auth (401),
  después validate (400) y al final el controlador (404, 403 o éxito).
*/

const express = require("express");
const { auth } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const {
  hamburguesaSchema,
  hamburguesaPatchSchema,
  listQuerySchema,
} = require("../validators/schemas");
const c = require("../controllers/hamburguesasController");

const router = express.Router();

router.get("/", validate(listQuerySchema, "query"), c.listHamburguesas);
router.post("/", auth, validate(hamburguesaSchema), c.createHamburguesa);

// /stats va antes que /:id para que no se lea como un id.
router.get("/stats", c.getStats);

router.get("/:id", c.getHamburguesa);
router.put("/:id", auth, validate(hamburguesaSchema), c.updateHamburguesa);
router.patch("/:id", auth, validate(hamburguesaPatchSchema), c.updateHamburguesa);
router.delete("/:id", auth, c.deleteHamburguesa);

module.exports = router;
