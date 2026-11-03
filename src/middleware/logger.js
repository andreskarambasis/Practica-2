// Nombres: Andrés Karambasis · Rodrigo Nistál

// Middleware de aplicación: una línea "METHOD URL" por cada petición
// y next() para que la petición siga su camino.
function logger(req, res, next) {
  console.log(`${req.method} ${req.url}`);
  next();
}

module.exports = logger;
