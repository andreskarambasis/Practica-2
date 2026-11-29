// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Middleware de validación reutilizable.

  Con origen body valida el cuerpo, y con origen query, los parámetros
  de la URL. Si falla, responde 400 con todas las incidencias a la vez,
  cada una con su campo. Si va bien, deja los datos limpios en
  req.validated. Zod descarta los campos que el esquema no conoce.
*/

function validate(esquema, origen = "body") {
  return (req, res, next) => {
    const resultado = esquema.safeParse(req[origen]);
    if (!resultado.success) {
      const errors = resultado.error.issues.map((issue) => ({
        field: issue.path.length > 0 ? issue.path.join(".") : origen,
        message: issue.message,
      }));
      return res.status(400).json({ errors });
    }
    req.validated = resultado.data;
    next();
  };
}

module.exports = { validate };
