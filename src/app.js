// Nombres: Andrés Karambasis · Rodrigo Nistál

/*
  src/app.js — construye y exporta la aplicación. NO llama a listen:
  eso lo hace server.js. Así la app se puede importar en pruebas sin
  abrir ningún puerto.

  El orden de los middleware importa: se ejecutan de arriba abajo.
*/

const path = require("path");
const express = require("express");
const logger = require("./middleware/logger");
const hamburguesasRouter = require("./routes/hamburguesas");

const app = express();

app.use(express.json()); // convierte el cuerpo JSON en req.body
app.use(logger);         // una línea por petición

// Cliente web: Express sirve los ficheros de public/ (index.html,
// styles.css, app.js). Como la página y la API salen del mismo servidor,
// comparten origen y fetch("/hamburguesas") funciona sin configurar CORS.
// Va antes de la API para que "/" entregue index.html.
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/hamburguesas", hamburguesasRouter);

// Cualquier ruta que no haya respondido antes: 404 en JSON.
app.use((req, res) => {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.path}` });
});

// Manejador centralizado de errores: SIEMPRE el último.
// Express lo reconoce porque tiene cuatro parámetros.
app.use((err, req, res, next) => {
  // JSON mal formado en el cuerpo: lo detecta express.json().
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      errors: [{ field: "body", message: "El cuerpo no es un JSON válido." }],
    });
  }

  // El detalle se queda en la terminal del servidor; al cliente nunca se
  // le envía la traza, solo un mensaje genérico.
  console.error(err);
  const status = err.status && err.status < 500 ? err.status : 500;
  res.status(status).json({
    error: status === 500 ? "Error interno del servidor." : err.message,
  });
});

module.exports = app;
