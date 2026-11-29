// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Esquemas Zod de todas las entradas.

  Las reglas de la hamburguesa son las mismas de P1. Cada campo tiene un
  mensaje distinto si falta o si tiene el tipo equivocado.
*/

const { z } = require("zod");

const CATEGORIAS = ["clasica", "pollo", "vegetal", "especial"];
const CAMPOS_ORDENABLES = ["id", "nombre", "precio", "categoria"];

// Mensaje según si el campo falta o tiene otro tipo.
const mensajes = (siFalta, siTipo) => ({
  error: (issue) => (issue.input === undefined ? siFalta : siTipo),
});

// ---------- Hamburguesa ----------

const campos = {
  // pipe: primero comprueba que es texto y, solo si lo es, recorta y mide.
  // Sin pipe, un valor que no es texto recibía también el error de longitud.
  nombre: z
    .string(mensajes("El nombre es obligatorio.", "El nombre debe ser texto."))
    .pipe(
      z
        .string()
        .trim()
        .min(2, { error: "El nombre debe tener entre 2 y 60 caracteres." })
        .max(60, { error: "El nombre debe tener entre 2 y 60 caracteres." })
    ),
  precio: z
    .number(mensajes("El precio es obligatorio.", "El precio debe ser un número."))
    .min(1, { error: "El precio debe estar entre 1 y 50 €." })
    .max(50, { error: "El precio debe estar entre 1 y 50 €." }),
  vegetariana: z.boolean(mensajes("Indica si es vegetariana.", "Vegetariana debe ser true o false.")),
  categoria: z.enum(
    CATEGORIAS,
    mensajes("La categoría es obligatoria.", `La categoría debe ser una de: ${CATEGORIAS.join(", ")}.`)
  ),
};

const cuerpoObjeto = { error: "El cuerpo debe ser un objeto JSON." };

// POST y PUT: los cuatro campos obligatorios. z.object descarta los
// campos desconocidos, como id o propietarioId, así que no se pueden falsear.
const hamburguesaSchema = z.object(campos, cuerpoObjeto);

// PATCH: los mismos campos, todos opcionales, pero al menos uno.
const hamburguesaPatchSchema = z
  .object(campos, cuerpoObjeto)
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, {
    error: "Envía al menos un campo: nombre, precio, vegetariana o categoria.",
  });

// ---------- Parámetros de la URL ----------

// Entero escrito solo con cifras, dentro de [min, max]. Si no viene, vale porDefecto.
const entero = (campo, min, max, porDefecto) =>
  z
    .string({ error: `${campo} solo puede aparecer una vez.` })
    .regex(/^\d+$/, { error: `${campo} debe ser un número entero.` })
    .transform(Number)
    .pipe(
      z
        .number()
        .min(min, { error: `${campo} debe estar entre ${min} y ${max}.` })
        .max(max, { error: `${campo} debe estar entre ${min} y ${max}.` })
    )
    .default(porDefecto);

const paginacion = {
  page: entero("page", 1, 1000000, 1),
  limit: entero("limit", 1, 100, 10),
};

const listQuerySchema = z.object({
  ...paginacion,
  search: z.string({ error: "search solo puede aparecer una vez." }).optional(),
  vegetariana: z
    .enum(["true", "false"], { error: "vegetariana debe ser true o false." })
    .transform((v) => v === "true")
    .optional(),
  categoria: z.enum(CATEGORIAS, { error: `categoria debe ser una de: ${CATEGORIAS.join(", ")}.` }).optional(),
  sort: z.enum(CAMPOS_ORDENABLES, { error: `sort debe ser uno de: ${CAMPOS_ORDENABLES.join(", ")}.` }).default("id"),
  order: z.enum(["asc", "desc"], { error: "order debe ser asc o desc." }).default("asc"),
});

// ---------- Autenticación ----------

const registerSchema = z.object({
  email: z.email({ error: "Introduce un correo válido." }),
  // bcrypt solo usa los primeros 72 bytes: más largo se rechaza.
  password: z
    .string(mensajes("La contraseña es obligatoria.", "La contraseña debe ser texto."))
    .min(8, { error: "La contraseña debe tener al menos 8 caracteres." })
    .refine((p) => Buffer.byteLength(p, "utf8") <= 72, { error: "La contraseña es demasiado larga." }),
});

const loginSchema = z.object({
  email: z.string(mensajes("El correo es obligatorio.", "El correo debe ser texto.")),
  password: z.string(mensajes("La contraseña es obligatoria.", "La contraseña debe ser texto.")),
});

module.exports = {
  hamburguesaSchema,
  hamburguesaPatchSchema,
  listQuerySchema,
  registerSchema,
  loginSchema,
};
