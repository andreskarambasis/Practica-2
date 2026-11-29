// Nombres: Andrés Karambasis y Rodrigo Nistál

// Registro y login.
const express = require("express");
const { validate } = require("../middleware/validate");
const { registerSchema, loginSchema } = require("../validators/schemas");
const { register, login } = require("../controllers/authController");

const router = express.Router();

router.post("/register", validate(registerSchema), register);
router.post("/login", validate(loginSchema), login);

module.exports = router;
