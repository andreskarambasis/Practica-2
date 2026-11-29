// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Registro y login.
  Los datos ya llegan validados por el middleware validate (req.validated).
*/

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { users } = require("../models");
const { JWT_SECRET } = require("../middleware/auth");

async function register(req, res) {
  const { email, password } = req.validated;

  if (await users.findByEmail(email)) {
    return res.status(409).json({ error: "Ya existe un usuario con ese correo." });
  }

  const passwordHash = await bcrypt.hash(password, 10); // coste 10
  const nuevo = await users.create({ email, passwordHash });
  res.status(201).json({ id: nuevo.id, email: nuevo.email });
}

async function login(req, res) {
  const { email, password } = req.validated;
  const user = await users.findByEmail(email);

  // Mismo 401 si el correo no existe o si la contraseña no coincide:
  // así no se revela qué correos están registrados.
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Correo o contraseña incorrectos." });
  }

  const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: "1h" });
  res.json({ token });
}

module.exports = { register, login };
