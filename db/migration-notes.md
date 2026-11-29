# Notas de migración: de P1 (memoria) a P2 (PostgreSQL)

Nombres: Andrés Karambasis y Rodrigo Nistál

## Correspondencia de campos

| Campo en P1 (JSON) | Tipo en P1 | Columna en PostgreSQL | Tipo en PostgreSQL | Campo en el contrato de P2 |
|---|---|---|---|---|
| `id` | número (contador `nextId`) | `id` | `SERIAL PRIMARY KEY` | `id` |
| `nombre` | string | `nombre` | `TEXT` | `nombre` |
| `precio` | number | `precio` | `NUMERIC(5,2)` | `precio` |
| `vegetariana` | boolean | `vegetariana` | `BOOLEAN` | `vegetariana` |
| `categoria` | string | `categoria` | `TEXT` | `categoria` |
| | | `owner_id` | `INT NOT NULL`, clave foránea a `users(id)` | `propietarioId` |
| | | `created_at` | `TIMESTAMP DEFAULT NOW()` | no se expone |

Tabla nueva `users`: `id`, `email` (`UNIQUE`), `password_hash`, `role` (`user` o `admin`) y `created_at`.

## Cambios de tipo o nombre

- `precio`: era un `number` de JavaScript y pasa a `NUMERIC(5,2)`, un decimal exacto con 2 decimales. Así no hay errores de redondeo como `0.1 + 0.2`. `pg` devuelve `NUMERIC` como texto (`"9.90"`), y el mapper (`src/lib/mapper.js`) lo convierte otra vez a número (`9.9`). El cliente sigue recibiendo un número.
- De `owner_id` a `propietarioId`: en SQL se usa `snake_case` y en el JSON `camelCase`. El mapper hace la traducción, así que ningún nombre del contrato de P1 cambia.
- `id`: antes lo generaba `nextId++`; ahora lo genera la secuencia de `SERIAL`.
- Las reglas de P1 (longitud del nombre, rango del precio, categorías) se siguen comprobando en la API, ahora con Zod.

## Tratamiento de los datos existentes

En P1 los datos solo vivían en memoria y se perdían al reiniciar: no había nada guardado que migrar.

- Las 6 hamburguesas iniciales de P1 (`src/data/store.js`) se copian, con los mismos id (1–6), en `db/seed.js`.
- Al no tener dueño en P1, se asignan al usuario `cocina@americanstyle.local`.
- El seed añade 20 hamburguesas más (26 en total) repartidas entre 3 usuarios.
- `seed` hace `TRUNCATE ... RESTART IDENTITY`: deja la base de datos siempre en el mismo estado y los id vuelven a empezar en 1.

## Migraciones

| Fichero | Qué hace |
|---|---|
| `db/migrations/001_create_users.sql` | Crea `users`. |
| `db/migrations/002_create_hamburguesas.sql` | Crea `hamburguesas` con `owner_id` apuntando a `users(id)`. |

`npm run migrate` (`db/migrate.js`) las aplica en orden de nombre sobre la base de datos vacía. Es lo mismo que ejecutar cada fichero con `psql -f`.

`ON DELETE CASCADE`: si se borra un usuario, se borran sus hamburguesas. No hay ningún endpoint que borre usuarios; es solo para que la base de datos no quede con hamburguesas sin dueño.

## Capas modificadas

| Capa | P1 | P2 |
|---|---|---|
| Datos | `src/data/store.js` (array en memoria) | `src/models/index.js` (conexión `pg`), `usersModel.js` y `hamburguesasModel.js` (fábricas que reciben `db`) |
| Búsqueda, filtros, orden y paginación | JavaScript (`filter`, `sort`, `slice`) | SQL: `WHERE … ILIKE`, `ORDER BY` con lista blanca de columnas, `LIMIT`/`OFFSET` y `COUNT(*)` para el total |
| `/stats` | Bucle en el controlador | Consulta agregada en el modelo (`COUNT`, `FILTER`, `AVG`, `GROUP BY`) |
| Conversión fila ↔ contrato | No hacía falta | `src/lib/mapper.js` |
| Validación | `src/validators/hamburguesaValidator.js` (a mano) | `src/validators/schemas.js` (Zod) y `src/middleware/validate.js` |
| Autenticación | | `src/middleware/auth.js`, `src/controllers/authController.js`, `src/routes/auth.js` |
| Controlador | Funciones síncronas | Funciones `async`; Express 5 envía sus errores al manejador de errores |
| Configuración | | `.env` con `DATABASE_URL` y `JWT_SECRET` (plantilla `.env.example`) |
| Cliente | `public/` servido por Express | `client/` con React y Vite; se quita `express.static` |
