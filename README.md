# Práctica 2, American Style: API con PostgreSQL y cliente React

Programación de Aplicaciones Web (G247), CUNEF Escuela Politécnica Superior

## Integrantes

- Andrés Karambasis
- Rodrigo Nistál

## Tema y recurso

American Style es una hamburguesería de Madrid. Su recurso, como en P1, son las hamburguesas de la carta. P2 amplía P1:

- la API guarda los datos en PostgreSQL;
- añade usuarios con login (JWT) y permisos;
- valida con Zod;
- el cliente vanilla se sustituye por un cliente React (Vite) en `client/`.

### Versión anterior (P1)

P1 sigue en el historial del repositorio, en el commit [`02317a6`](https://github.com/andreskarambasis/g247-practica-andreskarambasis/commit/02317a6fe4fd8be5a80e3f5ee4d883005ce8daa1). Se puede consultar con `git checkout 02317a6`, y `git checkout main` vuelve a la versión actual.

---

## Arranque desde un clon limpio

El proyecto necesita Node.js 20.6 o superior y PostgreSQL. Se ha probado con PostgreSQL 16.

### 1. PostgreSQL

La API usa una base de datos vacía llamada `american_style`. En Windows, el instalador de postgresql.org pide una contraseña para el usuario `postgres`, y la base de datos se crea desde SQL Shell (psql) con:

```sql
CREATE DATABASE american_style;
```

### 2. API

La configuración va en un fichero `.env`, que se crea a partir de `.env.example` (`copy .env.example .env` en PowerShell). En `DATABASE_URL` van el usuario, la contraseña y la base de datos de PostgreSQL, y en `JWT_SECRET` una cadena larga cualquiera. `.env` no se sube al repositorio.

La API se instala y se arranca con:

```bash
npm install
npm run migrate
npm run seed
npm start
```

- `migrate` crea las tablas a partir de `db/migrations`, en orden. Se ejecuta una vez, sobre la base de datos vacía.
- `seed` vacía las tablas y carga los datos de demostración: 3 usuarios y 26 hamburguesas.
- `start` deja la API en `http://localhost:3000`.
- Si falta `DATABASE_URL` o `JWT_SECRET`, la API no arranca y lo indica.

### 3. Cliente

El cliente se arranca en una segunda terminal, con la API ya en marcha:

```bash
cd client
npm install
npm run dev
```

Queda en `http://localhost:5173`. Vite reenvía las peticiones `/api/...` a `http://localhost:3000` (ver `client/vite.config.js`). Por eso la API no necesita CORS.

### Credenciales de demostración (solo locales)

| Rol | Correo | Contraseña | Hamburguesas propias |
|---|---|---|---|
| usuario | `cocina@americanstyle.local` | `cocina1234` | 11 (id 1–11) |
| usuario | `barra@americanstyle.local` | `barra1234` | 10 (id 12–21) |
| administrador | `admin@americanstyle.local` | `admin1234` | 5 (id 22–26) |

---

## Contrato HTTP

### Forma del recurso

```json
{ "id": 1, "nombre": "Classic Burger", "precio": 9.9, "vegetariana": false, "categoria": "clasica", "propietarioId": 1 }
```

| Campo | Tipo | Reglas |
|---|---|---|
| `id` | entero | Lo genera la base de datos. Si el cliente lo envía, se ignora. |
| `nombre` | texto | Obligatorio. Entre 2 y 60 caracteres, sin contar los espacios de los extremos. |
| `precio` | número | Obligatorio. De 1 a 50 €. |
| `vegetariana` | booleano | Obligatorio. `true` o `false`. |
| `categoria` | valores cerrados | Obligatorio. `clasica`, `pollo`, `vegetal` o `especial`. |
| `propietarioId` | entero | Nuevo. Id del usuario que la creó. Lo pone el servidor a partir del token; si el cliente lo envía, se ignora. |

### Endpoints

| Método | Ruta | Auth | Éxito | Errores |
|---|---|---|---|---|
| `POST` | `/auth/register` | no | `201` `{ id, email }` | `400`, `409` correo repetido |
| `POST` | `/auth/login` | no | `200` `{ token }` | `400`, `401` credenciales |
| `GET` | `/hamburguesas` | no | `200` `{ page, limit, total, items }` | `400` parámetros |
| `GET` | `/hamburguesas/stats` | no | `200` resumen | |
| `GET` | `/hamburguesas/:id` | no | `200` elemento | `404` |
| `POST` | `/hamburguesas` | sí | `201` + `Location` | `401`, `400` |
| `PUT` | `/hamburguesas/:id` | sí | `200` elemento sustituido | `401`, `400`, `404`, `403` |
| `PATCH` | `/hamburguesas/:id` | sí | `200` elemento actualizado | `401`, `400`, `404`, `403` |
| `DELETE` | `/hamburguesas/:id` | sí | `204` sin cuerpo | `401`, `404`, `403` |
| cualquiera | ruta inexistente | | | `404` JSON |

### Autenticación y permisos

- Registro: correo válido y contraseña de 8 caracteres como mínimo (y 72 bytes como máximo, el límite de bcrypt). Siempre crea usuarios con rol `user`: un campo `role` en el cuerpo se ignora. La contraseña se guarda como hash de bcrypt con coste 10.
- Login: devuelve un JWT que caduca en 1 hora. Si el correo no existe o la contraseña no coincide, responde el mismo `401`.
- Peticiones autenticadas: cabecera `Authorization: Bearer <token>`. Sin token, o con un token falso o caducado: `401`.
- Lecturas públicas. Si llevan cabecera `Authorization`, se ignora (incluso con un token falso).
- Quién ve qué. `GET /hamburguesas`, `GET /hamburguesas/:id` y `/stats` no piden token. Todos los roles (también los visitantes sin sesión) ven todas las hamburguesas: es la carta del restaurante. Por eso el listado, su `total` y `/stats` tienen el mismo alcance: la tabla completa.
- Escrituras:

| Quién | Crear | Editar / borrar las suyas | Editar / borrar las de otros |
|---|---|---|---|
| sin sesión | `401` | `401` | `401` |
| usuario (`user`) | sí | sí | `403` |
| administrador (`admin`) | sí | sí | sí |

- Orden de las comprobaciones en `PUT`, `PATCH` y `DELETE`: primero el token (`401`), luego el cuerpo (`400`), luego si existe (`404`) y por último si es suyo o es admin (`403`).

### Parámetros de `GET /hamburguesas`

Son opcionales y se pueden combinar. La búsqueda, los filtros, el orden y la paginación los hace PostgreSQL.

| Parámetro | Valores | Por defecto | Efecto |
|---|---|---|---|
| `search` | texto | | Búsqueda parcial en `nombre`, sin distinguir mayúsculas. |
| `vegetariana` | `true` \| `false` | | Filtra por el booleano. |
| `categoria` | `clasica` \| `pollo` \| `vegetal` \| `especial` | | Filtra por categoría. |
| `sort` | `id` \| `nombre` \| `precio` \| `categoria` | `id` | Columna de ordenación. Solo se admiten estas (lista blanca). |
| `order` | `asc` \| `desc` | `asc` | Sentido. Los empates se resuelven por `id` ascendente. |
| `page` | entero ≥ 1 | `1` | Página. |
| `limit` | entero de 1 a 100 | `10` | Elementos por página. |

- `total` es el número de hamburguesas que cumplen los filtros, antes de paginar. Con él el cliente calcula las páginas: `Math.ceil(total / limit)`.
- Una página más allá del final devuelve `items: []` con el `total` real.
- `page` y `limit` solo admiten dígitos. Un valor no válido o repetido responde `400`.
- Cualquier parámetro conocido repetido (`?sort=id&sort=precio`) o vacío salvo `search` (`?page=`) responde `400`. `search=` vacío no filtra.
- `order` distingue mayúsculas: `DESC` responde `400`. `page` admite como máximo 1 000 000.
- `categoria` se ordena alfabéticamente por su valor: `clasica`, `especial`, `pollo`, `vegetal`.
- Los parámetros desconocidos se ignoran (cambio respecto a P1, ver abajo). Con corchetes (`page[]=3`) el nombre es otro, así que también se ignoran.

### Validación y errores

Todas las entradas se validan con Zod en el middleware `validate`. Un `400` devuelve todas las incidencias a la vez, cada una con su campo:

```json
{ "errors": [{ "field": "precio", "message": "El precio debe estar entre 1 y 50 €." }] }
```

- `POST` y `PUT` exigen los cuatro campos. `PATCH` admite cualquier subconjunto, pero al menos uno: si no, `400` con `field: "body"`.
- Los campos desconocidos del cuerpo se descartan (`id`, `propietarioId`, `role`…). Un `PATCH` que solo trae campos desconocidos responde `400` con `field: "body"`.
- `nombre` se guarda sin los espacios de los extremos.
- El cuerpo solo se lee con `Content-Type: application/json`; si no, responde `400` con `field: "body"`. Más de 100 KB responde `413`.
- Si el `:id` no existe y el cuerpo es inválido, gana el `400` (la validación va antes, ver el orden de comprobaciones).
- Un JSON mal formado o un cuerpo que no es un objeto responde `400` con `field: "body"`.
- Los demás errores van como `{ "error": "..." }`: `401`, `403`, `404`, `409` y `500` (sin trazas).
- Un `:id` que no es un entero positivo (`abc`, `1.5`, `-3`) responde `404`.

### Resumen (`/stats`)

Lo calcula PostgreSQL con `COUNT`, `AVG` y `GROUP BY` en cada petición. Con la carta vacía, `precioMedio` es `null`.

```json
{ "total": 26, "vegetarianas": 7, "precioMedio": 11.62, "porCategoria": { "clasica": 7, "pollo": 6, "vegetal": 7, "especial": 6 } }
```

### Ejemplos

```bash
# Login
curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" \
  -d '{"email":"cocina@americanstyle.local","password":"cocina1234"}'
# {"token":"eyJhbGciOi..."}

# Listado filtrado y paginado
curl "http://localhost:3000/hamburguesas?search=chicken&sort=precio&order=desc&page=1&limit=2"
# {"page":1,"limit":2,"total":5,"items":[{"id":21,"nombre":"Avocado Chicken",...},{"id":13,...}]}

# Crear (con el token del login)
curl -i -X POST http://localhost:3000/hamburguesas -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"nombre":"Smash Doble","precio":13,"vegetariana":false,"categoria":"especial"}'
# HTTP/1.1 201 Created
# Location: /hamburguesas/27

# Editar una ajena con un usuario normal
curl -X PATCH http://localhost:3000/hamburguesas/12 -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token de cocina>" -d '{"precio":10}'
# 403 {"error":"Solo puedes modificar tus propias hamburguesas."}
```

---

## Qué cambió respecto a P1

Contrato HTTP

| Antes (P1) | Ahora (P2) | Motivo |
|---|---|---|
| `GET /hamburguesas` devolvía un array. | Devuelve `{ page, limit, total, items }`. | El cliente necesita el total para paginar. |
| Paginación con `limit` y `offset`, sin límite por defecto. | `page` (≥ 1) y `limit` (1–100, por defecto 10). `offset` ya no existe. | Lo pide el enunciado. |
| Un parámetro desconocido daba `400`. | Se ignora. | Zod descarta lo desconocido, igual que en el cuerpo. |
| Cualquiera podía crear, editar y borrar. | Escrituras con token; solo el dueño o un admin. | Autenticación y permisos. |
| En `PUT`/`PATCH`, el `404` iba antes que el `400`. | Primero `401`, luego `400`, `404` y `403`. | La validación es ahora un middleware que va antes del controlador. |
| El recurso tenía 5 campos. | Añade `propietarioId`. | Clave foránea al propietario. |
| | `/auth/register` y `/auth/login`. | Nuevos. |

Lo demás se conserva: los nombres y reglas de los campos, los mensajes de error, `Location` en el `201`, el `204` del `DELETE`, la forma de `/stats` y el `404` en JSON.

Capas

- Datos: el array en memoria (`src/data/store.js`) se sustituye por PostgreSQL y `src/models/`. El modelo incluye la consulta paginada por propietario (`findByOwner`). Detalle en [`db/migration-notes.md`](db/migration-notes.md).
- Validación: el validador escrito a mano se sustituye por esquemas Zod (`src/validators/schemas.js`) y el middleware `src/middleware/validate.js`.
- Autenticación: nuevos `src/middleware/auth.js`, `src/controllers/authController.js` y `src/routes/auth.js`.
- Configuración: `DATABASE_URL` y `JWT_SECRET` en `.env` (plantilla en `.env.example`).
- Cliente: `public/` (HTML + JS con `fetch`) se elimina y lo sustituye `client/` (React + Vite + axios + React Router). Express ya no sirve ficheros estáticos.

---

## Cliente React (`client/`)

| Ruta | Página | Protegida |
|---|---|---|
| `/` | Carta: búsqueda, filtros, orden y paginación en servidor | no |
| `/hamburguesas/:id` | Detalle | no |
| `/nueva` | Formulario de creación | sí |
| `/hamburguesas/:id/editar` | Formulario de edición (usa `PUT`) | sí |
| `/login` | Inicio de sesión | no |
| cualquier otra | Página no encontrada | no |

- `AuthContext.jsx`: guarda el token en `localStorage` (la sesión se recupera al recargar), expone `isLoggedIn`, `signIn` y `signOut`.
- `api.js`: todas las peticiones pasan por aquí. Añade el token, convierte los errores en mensajes y cierra la sesión si una petición con token recibe `401`.
- `hooks/useFetch.js`: devuelve `{ data, loading, error, reload }` y se usa en la lista, el detalle y el formulario. El detalle vuelve a pedir los datos cuando cambia el `id` de la URL.
- Estados: carga, error (con «Reintentar»), vacío y éxito.
- Formulario: muestra cada incidencia de Zod debajo de su campo.
- Estilos: un único fichero CSS (`client/src/styles.css`), la hoja de P1 adaptada: misma paleta y tipografías, foco visible y breakpoint en 768 px (la tabla pasa a tarjetas).
- Los botones Editar y Eliminar aparecen con la sesión iniciada. Si la hamburguesa es de otro usuario y quien la edita no es admin, la API responde `403` y el cliente muestra el mensaje.

---

## Inteligencia artificial

En `AI/`:

- [`agents.md`](AI/agents.md): configuración del tester agent y del agente UX/UI.
- [`review-log.md`](AI/review-log.md): qué se pidió, qué se comprobó y qué se aceptó, corrigió o descartó, en P1 y en P2.
