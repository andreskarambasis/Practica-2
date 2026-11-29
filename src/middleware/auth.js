// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Exige un JWT válido.

  Lee el token de la cabecera Authorization, comprueba su firma con
  JWT_SECRET y guarda en req.user el id y el rol del usuario.
  Si no hay token, o es falso o está caducado, responde 401.
*/

const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error("Falta la variable de entorno JWT_SECRET (ver .env.example).");
}

function auth(req, res, next) {
  const cabecera = req.headers.authorization || "";
  const token = cabecera.startsWith("Bearer ") ? cabecera.slice("Bearer ".length) : null;
  if (!token) {
    return res.status(401).json({ error: "Falta el token de autenticación." });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Token no válido o caducado." });
  }
}

module.exports = { auth, JWT_SECRET };
