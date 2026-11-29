// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Datos iniciales de demostración.

  Vacía las tablas y crea 3 usuarios y 26 hamburguesas repartidas entre
  los dos usuarios ordinarios y el administrador. Las 6 primeras son las
  de P1. Las contraseñas se guardan con bcrypt, coste 10.
  Solo para uso local: las credenciales están en el README.
*/

const bcrypt = require("bcryptjs");
const { Pool } = require("pg");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const usuarios = [
  { email: "cocina@americanstyle.local", password: "cocina1234", role: "user" },
  { email: "barra@americanstyle.local", password: "barra1234", role: "user" },
  { email: "admin@americanstyle.local", password: "admin1234", role: "admin" },
];

// [nombre, precio, vegetariana, categoria, índice del propietario en usuarios]
const hamburguesas = [
  ["Classic Burger", 9.9, false, "clasica", 0],
  ["Spicy BBQ", 11.2, false, "especial", 0],
  ["Crispy Chicken", 10.5, false, "pollo", 0],
  ["Garden Veggie", 9.5, true, "vegetal", 0],
  ["Double Cheese", 12.5, false, "clasica", 0],
  ["Halloumi Grill", 11.9, true, "vegetal", 0],
  ["Bacon Royale", 12.9, false, "clasica", 0],
  ["Smash Burger", 10.9, false, "clasica", 0],
  ["Chicken Ranch", 10.9, false, "pollo", 0],
  ["Black Bean Burger", 9.9, true, "vegetal", 0],
  ["Blue Cheese", 13.5, false, "especial", 0],
  ["Texas Burger", 13.9, false, "especial", 1],
  ["Buffalo Chicken", 11.5, false, "pollo", 1],
  ["Mushroom Swiss", 12.2, false, "clasica", 1],
  ["Falafel Burger", 9.8, true, "vegetal", 1],
  ["Truffle Burger", 15.5, false, "especial", 1],
  ["Honey Mustard Chicken", 11.2, false, "pollo", 1],
  ["Quinoa Burger", 10.2, true, "vegetal", 1],
  ["Cheeseburger Junior", 6.5, false, "clasica", 1],
  ["Pulled Pork", 13.2, false, "especial", 1],
  ["Avocado Chicken", 11.9, false, "pollo", 1],
  ["Beyond Classic", 12.9, true, "vegetal", 2],
  ["Onion Rings Burger", 12.4, false, "especial", 2],
  ["Nashville Hot", 12.5, false, "pollo", 2],
  ["Western Burger", 13.4, false, "clasica", 2],
  ["Portobello Burger", 11.4, true, "vegetal", 2],
];

async function main() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // RESTART IDENTITY reinicia los id: la primera hamburguesa vuelve a ser la 1.
    await client.query("TRUNCATE hamburguesas, users RESTART IDENTITY");

    const ids = [];
    for (const u of usuarios) {
      const hash = await bcrypt.hash(u.password, 10);
      const { rows } = await client.query(
        "INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id",
        [u.email, hash, u.role]
      );
      ids.push(rows[0].id);
    }

    for (const [nombre, precio, vegetariana, categoria, dueno] of hamburguesas) {
      await client.query(
        "INSERT INTO hamburguesas (nombre, precio, vegetariana, categoria, owner_id) VALUES ($1, $2, $3, $4, $5)",
        [nombre, precio, vegetariana, categoria, ids[dueno]]
      );
    }

    await client.query("COMMIT");
    console.log(`Creados ${usuarios.length} usuarios y ${hamburguesas.length} hamburguesas.`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
