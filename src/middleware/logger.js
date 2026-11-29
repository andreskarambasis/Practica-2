// Nombres: Andrés Karambasis y Rodrigo Nistál

// Middleware de aplicación: escribe el método y la URL de cada petición
// y next() para que la petición siga su camino.
function logger(req, res, next) {
  console.log(`${req.method} ${req.url}`);
  next();
}

module.exports = logger;
