// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Acceso a la tabla users.
  password_hash solo sale de aquí en findByEmail, que usa el login.
*/

function createUsersModel(db) {
  return {
    async findByEmail(email) {
      const { rows } = await db.query(
        "SELECT id, email, password_hash, role FROM users WHERE email = $1",
        [email]
      );
      return rows[0] ?? null;
    },

    // El registro siempre crea usuarios ordinarios: el rol no se recibe.
    async create({ email, passwordHash }) {
      const { rows } = await db.query(
        "INSERT INTO users (email, password_hash, role) VALUES ($1, $2, 'user') RETURNING id, email, role",
        [email, passwordHash]
      );
      return rows[0];
    },
  };
}

module.exports = { createUsersModel };
