# Práctica 1 — American Style API

**Programación de Aplicaciones Web (G247) · CUNEF Escuela Politécnica Superior**

## Integrantes

- Andrés Karambasis
- Rodrigo Nistál

## Tema y recurso

**American Style** es una hamburguesería de Madrid, el tema de los laboratorios del bloque I.

La aplicación gestiona un único recurso, las **hamburguesas de la carta**, y tiene dos partes:

- una API REST hecha con Node.js y Express, que guarda los datos en memoria;
- un cliente web en HTML, CSS y JavaScript sin frameworks, que la consume con `fetch`.

## Instalación y ejecución

Se necesita **Node.js 18 o superior**.

```bash
npm install
npm start
```

- Cliente web: `http://localhost:3000/`
- API: `http://localhost:3000/hamburguesas`

Los datos viven solo en memoria: al reiniciar el servidor, la carta vuelve a las seis hamburguesas iniciales.

---

## Forma del recurso

```json
{ "id": 1, "nombre": "Classic Burger", "precio": 9.9, "vegetariana": false, "categoria": "clasica" }
```

| Campo | Tipo | Reglas |
|---|---|---|
| `id` | entero | Lo genera el servidor. Si el cliente lo envía, se ignora. |
| `nombre` | texto | Obligatorio. Entre 2 y 60 caracteres, sin contar los espacios de los extremos. |
| `precio` | número | Obligatorio. De 1 a 50 €. |
| `vegetariana` | booleano | Obligatorio. `true` o `false`. |
| `categoria` | valores cerrados | Obligatorio. `clasica`, `pollo`, `vegetal` o `especial`. |

Los campos desconocidos no se guardan. Un 400 devuelve **todas** las incidencias a la vez:

```json
{ "errors": [{ "field": "precio", "message": "El precio debe estar entre 1 y 50 €." }] }
```

---

## Endpoints

| Método | Ruta | Éxito | Errores |
|---|---|---|---|
| `GET` | `/hamburguesas` | `200` lista | `400` parámetro desconocido o mal formado |
| `GET` | `/hamburguesas/stats` | `200` resumen | — |
| `POST` | `/hamburguesas` | `201` + cabecera `Location` | `400` validación o JSON mal formado |
| `GET` | `/hamburguesas/:id` | `200` elemento | `404` |
| `PUT` | `/hamburguesas/:id` | `200` elemento sustituido | `404` · `400` |
| `PATCH` | `/hamburguesas/:id` | `200` elemento actualizado | `404` · `400` |
| `DELETE` | `/hamburguesas/:id` | `204` sin cuerpo | `404` |
| cualquiera | ruta inexistente | — | `404` JSON |

### Códigos de estado

| Código | Significado |
|---|---|
| `200` | Correcto. |
| `201` | Creado. Incluye `Location: /hamburguesas/<id>`. |
| `204` | Eliminado, sin cuerpo. |
| `400` | Datos o parámetros incorrectos: `{ "errors": [...] }`. |
| `404` | No existe el id o la ruta: `{ "error": "..." }`. |
| `500` | Error interno: `{ "error": "Error interno del servidor." }`, sin trazas. |

### Casos límite

- Un `:id` que no es un entero positivo (`abc`, `1.5`, `-3`) responde `404`.
- En `PUT` y `PATCH`, el `404` va antes que el `400`.
- Un `PATCH` sin ningún campo válido (`{}`, `{"color":"rojo"}`, `{"id":5}`) responde `400` con `field: "body"`.
- El cuerpo solo se lee si llega con `Content-Type: application/json`. Si no, responde `400`.
- Un cuerpo de más de 100 KB responde `413` con `{ "error": "..." }`.
- Un método no soportado en una ruta existente (`DELETE /hamburguesas`) responde `404`, no `405`.
- El `field` de cada error es estable; el texto de `message` puede cambiar.
- `GET /` no es una ruta de la API: entrega el cliente web (ver «Contenido estático»).

### Parámetros de `GET /hamburguesas`

Son opcionales y se pueden combinar.

| Parámetro | Valores | Efecto |
|---|---|---|
| `search` | texto | Búsqueda parcial en `nombre`, sin distinguir mayúsculas. |
| `vegetariana` | `true` \| `false` | Filtra por el booleano. |
| `categoria` | `clasica` \| `pollo` \| `vegetal` \| `especial` | Filtra por categoría. |
| `sort` | `id` \| `nombre` \| `precio` \| `categoria` | Campo de ordenación (por defecto, `id`). |
| `order` | `asc` \| `desc` | Sentido (por defecto, `asc`). |
| `limit` | entero de 1 a 100 | Máximo de resultados. |
| `offset` | entero ≥ 0 | Resultados que se saltan. |

- **Ordenación:** el texto se ordena alfabéticamente en español. Los empates se resuelven por `id` ascendente, también con `order=desc`.
- **`limit` y `offset`:** solo admiten dígitos (`01` vale, `1e1` no).
- **Valores vacíos:** `search=` no filtra; cualquier otro parámetro vacío (`?sort=`) responde `400`.

### Política de parámetros desconocidos

**Se responde `400`.** Cuenta como error:

- un parámetro desconocido (`?color=rojo`);
- un valor no válido (`?limit=0`);
- un parámetro repetido (`?search=a&search=b`).

La respuesta enumera todos los problemas a la vez (`?color=rojo&limit=0` devuelve dos incidencias) y el servidor nunca se detiene.

**Motivo:** si se ignoraran, un error de escritura como `?categria=pollo` devolvería la carta entera sin avisar.

La política se aplica a `GET /hamburguesas`. Los demás endpoints no usan parámetros e ignoran los que reciban.

---

## Ejemplos

**Listar con filtros**

```bash
curl "http://localhost:3000/hamburguesas?vegetariana=true&sort=precio&order=desc"
```
```json
[
  { "id": 6, "nombre": "Halloumi Grill", "precio": 11.9, "vegetariana": true, "categoria": "vegetal" },
  { "id": 4, "nombre": "Garden Veggie", "precio": 9.5, "vegetariana": true, "categoria": "vegetal" }
]
```

**Resumen**

```bash
curl http://localhost:3000/hamburguesas/stats
```
```json
{ "total": 6, "vegetarianas": 2, "precioMedio": 10.92, "porCategoria": { "clasica": 2, "pollo": 1, "vegetal": 2, "especial": 1 } }
```

Se calcula en cada petición y nunca se guarda. Con la carta vacía, `precioMedio` es `null`.

**Obtener uno**

```bash
curl http://localhost:3000/hamburguesas/999
```
```json
{ "error": "Hamburguesa no encontrada." }
```

**Crear**

```bash
curl -i -X POST http://localhost:3000/hamburguesas \
  -H "Content-Type: application/json" \
  -d '{"nombre":"Smash Burger","precio":10,"vegetariana":false,"categoria":"clasica"}'
```
```http
HTTP/1.1 201 Created
Location: /hamburguesas/7
```
```json
{ "id": 7, "nombre": "Smash Burger", "precio": 10, "vegetariana": false, "categoria": "clasica" }
```

**Crear con errores**

```bash
curl -X POST http://localhost:3000/hamburguesas -H "Content-Type: application/json" \
  -d '{"nombre":"A","precio":"10"}'
```
```json
{
  "errors": [
    { "field": "nombre", "message": "El nombre debe tener entre 2 y 60 caracteres." },
    { "field": "precio", "message": "El precio debe ser un número." },
    { "field": "vegetariana", "message": "Indica si es vegetariana." },
    { "field": "categoria", "message": "La categoría es obligatoria." }
  ]
}
```

**Sustituir (PUT)**

```bash
curl -X PUT http://localhost:3000/hamburguesas/7 -H "Content-Type: application/json" \
  -d '{"nombre":"Smash Doble","precio":13,"vegetariana":false,"categoria":"especial"}'
```
```json
{ "id": 7, "nombre": "Smash Doble", "precio": 13, "vegetariana": false, "categoria": "especial" }
```

**Actualizar (PATCH)**

```bash
curl -X PATCH http://localhost:3000/hamburguesas/7 -H "Content-Type: application/json" \
  -d '{"precio":14.5}'
```
```json
{ "id": 7, "nombre": "Smash Doble", "precio": 14.5, "vegetariana": false, "categoria": "especial" }
```

**Eliminar**

```bash
curl -i -X DELETE http://localhost:3000/hamburguesas/7
```
```http
HTTP/1.1 204 No Content
```

---

## PUT frente a PATCH

- **`PUT` sustituye la hamburguesa entera.** Hay que enviar los cuatro campos y se aplica la validación completa.
- **`PATCH` cambia solo los campos enviados.** El resto se conserva y se aplica la validación parcial.

Por ejemplo, para cambiar solo el precio, con `PATCH` basta `{"precio": 14.5}`. Con `PUT` habría que reenviar todo.

**El cliente usa `PUT` al editar**, porque el formulario siempre envía los cuatro campos.

---

## Contenido estático

El cliente está en `public/`. Lo sirve Express con esta línea de `src/app.js`:

```js
app.use(express.static(path.join(__dirname, "..", "public")));
```

- **Dónde se instala:** después de `express.json()` y del `logger`, y antes de las rutas de `/hamburguesas`.
- **Por qué:** así la página y la API comparten origen (mismo servidor y mismo puerto), y el cliente puede llamar a `fetch("/hamburguesas")` sin configurar CORS.

## Por qué el filtrado se hace en el servidor

El cliente no descarga toda la carta para filtrarla. Envía la consulta (`?search=chi&categoria=pollo`) y recibe solo lo que coincide. Las razones:

- **Eficiencia:** con muchos elementos, mandarlos todos sería lento.
- **Una sola fuente de verdad:** cualquier cliente obtiene los mismos resultados.
- **Paginación:** `limit` y `offset` solo funcionan bien si se aplican sobre los datos completos.

---

## Tester agent

La carpeta `AI/` contiene la configuración del agente de pruebas (`agents.md`) y la revisión de lo que aportó (`review-log.md`).
