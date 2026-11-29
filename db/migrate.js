// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Aplica las migraciones de la carpeta migrations en orden de número
  sobre una base de datos vacía. Es lo mismo que ejecutar cada fichero
  con psql, pero sin necesitar psql.
*/

const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const carpeta = path.join(__dirname, "migrations");

async function main() {
  const ficheros = fs.readdirSync(carpeta).filter((f) => f.endsWith(".sql")).sort();
  for (const fichero of ficheros) {
    await pool.query(fs.readFileSync(path.join(carpeta, fichero), "utf8"));
    console.log(`Aplicada ${fichero}`);
  }
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
