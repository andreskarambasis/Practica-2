// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Crea la conexión y monta los modelos.

  Es el único sitio que conoce PostgreSQL. Los modelos reciben la conexión
  como parámetro, lo que se llama inyección de dependencias. En una prueba
  se les podría pasar otro objeto que tenga un método query.
*/

const { Pool } = require("pg");
const { createUsersModel } = require("./usersModel");
const { createHamburguesasModel } = require("./hamburguesasModel");

if (!process.env.DATABASE_URL) {
  throw new Error("Falta la variable de entorno DATABASE_URL (ver .env.example).");
}

const db = new Pool({ connectionString: process.env.DATABASE_URL });

module.exports = {
  db,
  users: createUsersModel(db),
  hamburguesas: createHamburguesasModel(db),
};
