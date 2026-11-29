# Registro de revisión de los agentes

Este registro continúa el de P1. La parte de P1 (tester agent) va primero; la de P2 (tester agent y agente UX/UI), al final, en «Práctica 2».

# Práctica 1, tester agent

Cada aportación relevante del agente: qué se le pidió, qué devolvió, cómo se comprobó y qué se aceptó, corrigió o rechazó, con el motivo.

Regla aplicada: ningún resultado del agente se dio por bueno sin reproducirlo a mano con `curl` o sin leer la prueba que lo generaba.

- Configuración del agente: [`agents.md`](agents.md).
- Primera revisión: hecha con Claude (asistente de IA) durante el desarrollo, el 3 de noviembre de 2026.
- Validado por: Andrés Karambasis y Rodrigo Nistál.

## Resumen

| # | Aportación del agente | Decisión | Cambio |
|---|---|---|---|
| 1 | Script de comprobaciones con 216 pruebas | Aceptado tras revisarlo | Resumen en `agents.md` |
| 2 | FAIL Q23b y Q23c: un 400 de consulta no devuelve todas las incidencias | Aceptado: fallo real de la API | Código corregido |
| 3 | INFO J08: un POST con `text/plain` se acepta con 201 | Rechazado: fallo de la prueba | Prueba corregida |
| 4 | Ambigüedad: orden alfabético por `nombre` sin definir | Aceptado: escondía un fallo real | Código corregido y README |
| 5 | Ocho huecos del contrato sin definir | Aceptados como aclaración | Solo README |
| 6 | `/stats` acepta parámetros desconocidos | Rechazado como fallo | README aclara el alcance |
| 7 | El contrato menciona detalles internos | Rechazado | Ninguno |
| 8 | `precioMedio: null` con la carta vacía, sin probar | Completado a mano | Ninguno |
| 9 | `GET /` devuelve HTML (marcado como dudoso) | Aclarado | README |

Resultado: antes de la revisión, 216 comprobaciones con 214 PASS y 2 FAIL. Después, 217 comprobaciones con 217 PASS y 0 FAIL. La 217 es la J08 corregida, que antes solo era INFO.

---

## 1. Generación de las comprobaciones

Qué se pidió: un script de comprobaciones HTTP de caja negra a partir del contrato y de la API en marcha. Estaba prohibido leer el código y se exigía ejecutarlo antes de informar (configuración completa en `agents.md`).

Qué devolvió: un script de `curl` con 216 comprobaciones agrupadas por endpoint y 19 anotaciones de casos que el contrato no definía. También un informe con 2 fallos y 14 ambigüedades.

Cómo se comprobó:

- Se leyó el script antes de usarlo.
- Las funciones auxiliares `req`, `eq`, `mk` y `e400` hacen lo que dicen.
- Cada ejecución usa un prefijo único (`Zqx<timestamp>`) y borra al terminar lo que ha creado: la comprobación Z01 lo verifica.
- Las pruebas de borde de las reglas son correctas: `1`/`50` frente a `0.99`/`50.01`, y 60 frente a 61 caracteres, calculados a partir del prefijo.

Decisión: aceptado, con una única corrección (la del apartado 3). El resumen de las comprobaciones está en `agents.md`.

---

## 2. FAIL Q23b y Q23c: incidencias incompletas en un 400 de consulta

Qué devolvió:

- `?color=rojo&limit=0` respondía 400 solo con el error de `color`.
- `?search=a&search=b&limit=0` respondía 400 solo con el error de `search`.

El agente citó el contrato: *«La respuesta enumera todos los problemas a la vez»*.

Cómo se comprobó:

- Se reprodujeron los dos casos con `curl` y se confirmó el comportamiento.
- En el código, `validateQuery` hacía un `return` en cuanto encontraba un parámetro desconocido o repetido, sin validar los valores del resto.

Decisión: aceptado. Es un fallo de la API, no del contrato ni de la prueba.

Corrección: en `src/validators/hamburguesaValidator.js`, `validateQuery` funciona ahora en dos pasadas y no corta en la primera:

1. Detecta los nombres desconocidos y los repetidos.
2. Valida el valor de los parámetros válidos.

Después del cambio, `?color=rojo&limit=0` devuelve las dos incidencias. Se añadió ese ejemplo al README para que la regla quede explícita.

---

## 3. INFO J08: POST con `Content-Type: text/plain` aceptado con 201

Qué devolvió: un POST con un JSON válido y `Content-Type: text/plain` había creado el elemento (201). El agente lo presentó como hueco del contrato: *«el servidor parsea igualmente»*.

Cómo se comprobó: el resultado era sospechoso, porque `express.json()` solo lee cuerpos `application/json`.

- Al repetirlo a mano con una sola cabecera `text/plain`, la API respondió 400 (`"El cuerpo debe ser un objeto JSON."`).
- Al leer la prueba, se vio el problema. La función `req` del script siempre añade `Content-Type: application/json`, y J08 le sumaba `-H 'Content-Type: text/plain'`. La petición salía con dos cabeceras `Content-Type` y el servidor usaba la primera.

Decisión: rechazado. La conclusión del agente era falsa y el error estaba en su prueba, no en la API.

Corrección:

- J08 se reescribió llamando a `curl` directamente, con una sola cabecera.
- Ahora es una comprobación real (espera 400) y pasa.
- El README documenta que el cuerpo solo se lee si llega como `application/json`.

Lección: un resultado inesperado del agente puede ser un fallo de la API o de su propia prueba. Aquí, reproducirlo a mano lo aclaró en un minuto.

---

## 4. Orden alfabético por `nombre`

Qué devolvió: como ambigüedad, el agente señaló que el contrato no dice qué comparación se usa al ordenar texto, en cuanto a mayúsculas y tildes. Él eligió nombres que no dependían de eso.

Cómo se comprobó: se crearon «zeta burger», «Ácida» y «Beta» y se pidió `?sort=nombre`. El resultado fue:

```text
Beta < Crispy Chicken < zeta burger < Ácida
```

«Ácida» salía la última. El almacén comparaba con `<` y `>`, que ordenan por el código de cada carácter: las tildes quedan detrás de la `z` y las minúsculas detrás de las mayúsculas.

Decisión: aceptado. El agente no lo marcó como fallo, pero la ambigüedad escondía un comportamiento incorrecto para una carta en español.

Corrección:

- En `src/data/store.js`, el texto se compara ahora con `localeCompare(b, "es", { sensitivity: "base" })`. Resultado: `Ácida < Beta < Crispy Chicken < zeta burger`.
- El README documenta la regla.

---

## 5. Huecos del contrato aclarados en el README

El agente encontró casos que el contrato no definía y anotó qué respondía la API en cada uno. Se revisó cada respuesta y en todos se consideró correcta. No se cambió el código; solo se documentaron:

| Hueco señalado | Comportamiento comprobado y documentado |
|---|---|
| Desempate en orden `desc` | Siempre por `id` ascendente. |
| `PATCH` con `{}`, `{"color":"rojo"}` o `{"id":5}` | 400 con `field: "body"`. El `id` cuenta como ignorado. |
| `PUT` a un id inexistente con cuerpo inválido | El 404 va antes que el 400. |
| Cuerpo del 413 | `{ "error": "..." }`. No es un error de campos. |
| `?vegetariana=` y `?sort=` vacíos | 400. Solo `search=` vacío equivale a no filtrar. |
| `limit=01` frente a `limit=1e1` | Solo se admiten dígitos: `01` es válido y `1e1` no. |
| Métodos no listados (`DELETE /hamburguesas`…) | 404 JSON. No se distingue 405. |
| Textos de `message` | `field` es estable; el texto puede cambiar. |

Todo está en las secciones «Casos límite» y «Parámetros de `GET /hamburguesas`» del README.

---

## 6. `/stats` acepta parámetros desconocidos

Qué devolvió: `GET /hamburguesas/stats?foo=1` responde 200. El agente lo presentó como un caso no definido.

Decisión: rechazado como fallo, y se aclara el alcance de la política.

- El enunciado define la política de parámetros dentro de «Consulta de la colección» (apartado 3.2), es decir, para `GET /hamburguesas`.
- `/stats` y los demás endpoints no tienen parámetros de consulta.
- Extender el 400 a todos ellos añadiría código sin que lo pida el enunciado.

El README indica ahora que la política se aplica a `GET /hamburguesas` y que los demás endpoints ignoran los parámetros.

---

## 7. Detalles internos en el contrato

Qué devolvió: el agente observó que el contrato menciona `validateHamburguesa(...)` y `express.json()`, que son detalles internos y no se pueden comprobar desde fuera.

Decisión: rechazado. La observación es cierta, pero el contrato es un fragmento del README, y el enunciado pide explícitamente que el README explique la validación completa y la parcial, y qué middleware se usa. Esas menciones no afectan a ninguna prueba.

---

## 8. `precioMedio: null` con la carta vacía

Qué devolvió: el agente no lo probó (S14), porque había que borrar datos que no eran suyos, y lo dejó anotado.

Decisión: se comprobó a mano para cubrir el hueco. Se borraron todos los elementos con `DELETE` y se pidió `/stats`:

```json
{ "total": 0, "vegetarianas": 0, "precioMedio": null, "porCategoria": { "clasica": 0, "pollo": 0, "vegetal": 0, "especial": 0 } }
```

Coincide con el README. No se añadió al script, porque vaciar la carta afectaría a quien lo ejecute con datos reales.

---

## 9. `GET /` devuelve HTML

Qué devolvió: el agente marcó X04 como dudosa, en vez de darla por fallo: el contrato habla de rutas inexistentes con 404 JSON, pero también menciona un cliente web.

Decisión: el agente tenía razón al dudar. `/` entrega el cliente (`express.static`) y no es una ruta de la API. Se añadió al README.

---

## Verificación final

Tras las correcciones, con el servidor reiniciado, se volvió a ejecutar el script del agente:

```text
TOTAL: 217 comprobaciones — PASS 217, FAIL 0 (INFO no evaluadas: 18)
```


---

# Práctica 2

- Agentes: `american-style-tester` (P2) y `american-style-ux`, configurados en [`agents.md`](agents.md).
- Revisión hecha con Claude (asistente de IA) el 29 de noviembre de 2026.
- Validado por: Andrés Karambasis y Rodrigo Nistál.

## Agente UX/UI

Qué se pidió: el componente de la tabla de la carta, a partir de una especificación cerrada (ver `agents.md`).

Qué se comprobó: se leyó el código, se integró en la página de la lista y se probó en el navegador con la API real, con y sin sesión, como usuario y como admin, y en un móvil.

| Punto | Decisión | Motivo |
|---|---|---|
| Los cuatro estados y sus `role` | Aceptado | Cumplen lo pedido. |
| `key={item.id}` en cada fila | Aceptado | Es estable y único; no usa el índice. |
| Semántica: `th` de columna y de fila, enlace para navegar y botón para borrar | Aceptado | Es correcta. Se ajustó el CSS a la celda `th`. |
| Faltaba el contenedor `.tabla-contenedor` | Corregido | El CSS lo necesita para no desbordar en móvil. |
| El `caption` contaba los elementos de la página como si fueran el total | Corregido | Se quitó el número; la página muestra el total de la API. |
| Nombres de clase distintos de los del CSS | Corregido | Se adaptó el CSS a los nombres del agente. |
| Confirmación antes de borrar (no pedida) | Aceptado | P1 ya la tenía. |

## Tester agent

Qué se pidió: comprobaciones de caja negra del contrato, con los resultados esperados por rol (ver `agents.md`).

Qué se comprobó: se leyó el script, se reprodujeron los fallos con `curl` y se repitió la ejecución completa tras cada cambio, con los datos recién cargados.

| Aportación | Decisión | Motivo |
|---|---|---|
| Script de 261 comprobaciones | Aceptado | Cubre todos los roles y errores del contrato. |
| FAIL: con `nombre: ["ab"]` salían dos errores para el mismo campo | Aceptado como mejora | El segundo («entre 2 y 60 caracteres») no tiene sentido si no es texto. Se corrigió el esquema con `pipe`: primero el tipo, después la longitud. El defecto era nuestro, no del agente. |
| FAIL: `?page[]=1` devuelve 200 | Rechazado | `page[]` es otro nombre de parámetro, y el contrato dice que los desconocidos se ignoran. Se corrigió la prueba. |
| Huecos del contrato (orden de categoría, parámetros repetidos, `Content-Type` y nombre recortado) | Aceptado | Se documentó en el README lo que ya hacía la API. |

## Revisión del alcance

Al repasar la entrega frente al enunciado, se quitó lo que no pide:

- el endpoint `/hamburguesas/mias` (la consulta por propietario se mantiene en el modelo);
- algunos detalles de la búsqueda, el correo y la base de datos;
- en el cliente, ocultar botones según el dueño (la API ya responde 403) y volver a la página anterior tras el login.

Con ello se retiraron 25 comprobaciones que probaban esas funciones. Ejecución final: 236 de 236 correctas.

## Defectos introducidos por un agente

El agente UX/UI introdujo uno: el `caption` contaba la página como si fuera el total. Se detectó y corrigió antes de guardar el componente en el repositorio, así que ningún commit lo contiene y no hay commit que enlazar. El tester agent no modificó código.

## Reflexión

- Tiempo ahorrado: el tester escribió y ejecutó 261 comprobaciones en unos 4 minutos; a mano habríamos probado muchas menos combinaciones de roles. El agente UX/UI dio en segundos una vista accesible.
- Lo que necesitó revisión: la integración, porque el agente no conocía nuestro CSS ni la paginación, y la clasificación de los fallos, porque un FAIL no siempre es un error de la API.
- Regla mantenida de P1: nada del agente se dio por bueno sin reproducirlo con `curl` o en el navegador.
