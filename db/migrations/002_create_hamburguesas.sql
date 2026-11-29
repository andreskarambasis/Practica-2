-- Nombres: Andrés Karambasis y Rodrigo Nistál
-- Tabla de hamburguesas. owner_id es la clave foránea hacia su propietario.
CREATE TABLE hamburguesas (
  id SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL,
  precio NUMERIC(5, 2) NOT NULL,
  vegetariana BOOLEAN NOT NULL,
  categoria TEXT NOT NULL,
  owner_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
