-- Nombres: Andrés Karambasis y Rodrigo Nistál
-- Tabla de usuarios. El correo es único y la contraseña se guarda solo
-- como hash de bcrypt. El rol es user o admin.
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
