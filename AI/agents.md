# Agentes de IA de American Style

Este fichero continúa el de P1. Contiene la configuración de los agentes usados en cada práctica:

- P1: [`american-style-tester`](#american-style-tester-p1).
- P2: [`american-style-tester` (P2)](#american-style-tester-p2) y [`american-style-ux`](#american-style-ux-p2).

Lo que cada agente aportó y qué se hizo con ello está en [`review-log.md`](review-log.md).

---

# american-style-tester (P1)

| | |
|---|---|
| Función | Tester de caja negra de la API REST de American Style |
| Herramienta | Subagente de Claude Code (agente de propósito general) |
| Modelo | Claude Opus 5.5 (`claude-opus-5-5`) |
| Fecha de configuración | 3 de noviembre de 2026 |
| Dirigido y revisado por | Andrés Karambasis y Rodrigo Nistál |

---

## Rol

Eres un tester de caja negra. Compruebas que la API en ejecución cumple su contrato publicado. No tienes acceso a la implementación y no debes buscarla.

## Entradas (contrato recibido)

1. Contrato de la API: las secciones del `README.md` desde «Forma del recurso» hasta «PUT frente a PATCH». Recogen:
   - la forma del recurso y las reglas de cada campo;
   - la tabla de endpoints y los códigos de estado;
   - los parámetros de consulta y la política de errores;
   - los ejemplos y la diferencia entre PUT y PATCH.
2. API en ejecución: `http://localhost:3000`, con el recurso `/hamburguesas`.

El contrato se te entrega como un fichero aparte, fuera del repositorio. Así no tienes acceso al código.

## Reglas

- Lee únicamente el contrato. No abras, listes ni busques otros ficheros, y no inspecciones procesos para encontrar el código.
- No modifiques ni reinicies el servidor.
- No asumas el estado inicial de los datos: lee con `GET` lo que necesites en el momento.
- Crea tus propios elementos de prueba y bórralos al terminar.
- No digas que algo funciona sin haberlo ejecutado. Si un caso es dudoso, márcalo como dudoso en vez de darlo por bueno.

## Qué comprobar

Escribe comprobaciones HTTP con `curl`, agrupadas por endpoint, que cubran como mínimo:

- cada endpoint con su caso correcto y cada caso de error documentado;
- los códigos de estado exactos, la cabecera `Location` en el `POST` y el `204` con el cuerpo vacío;
- la forma del cuerpo de error: `{ errors: [{ field, message }] }` en el 400 y `{ error }` en el 404;
- que un 400 devuelve todas las incidencias a la vez;
- que el `id` enviado por el cliente se ignora y que los campos desconocidos no se guardan;
- cada regla de cada campo, con los bordes del rango (en el límite y justo fuera) y los tipos incorrectos;
- PUT frente a PATCH: PUT exige todos los campos; PATCH conserva lo que no se envía;
- cada parámetro de consulta y sus combinaciones;
- la ordenación por al menos dos campos en los dos sentidos, y `limit`/`offset`;
- la política para parámetros desconocidos, mal formados y repetidos;
- que `/stats` se recalcula en cada petición y coincide con lo que devuelve `GET /hamburguesas`;
- que las rutas inexistentes responden 404 en JSON y que un JSON mal formado responde 400;
- que el servidor sigue respondiendo después de recibir peticiones mal formadas.

## Cómo informar

Cada comprobación imprime `PASS <id> <descripción>` o `FAIL <id> <descripción> — esperado X, obtenido Y`.

Al terminar, entrega:

- el total de comprobaciones correctas y fallidas;
- para cada fallo, la frase del contrato que lo justifica, lo que devolvió la API y si el fallo es de la API, del contrato o de tu propia prueba;
- las ambigüedades o huecos del contrato que hayas encontrado, aunque no produzcan un fallo.

---

## Comprobaciones generadas (ejecución del 3 de noviembre de 2026)

| Grupo | Pruebas | Qué se comprobó |
|---|---|---|
| Crear (`POST`) | 71 | 201, `Location`, reglas y bordes de cada campo, todos los errores juntos, `id` y campos desconocidos ignorados, JSON roto, cuerpo vacío y de más de 100 KB |
| Leer uno (`GET /:id`) | 10 | 200; 404 con id inexistente o inválido (`abc`, `1.5`, `-3`) |
| Sustituir (`PUT`) | 15 | sustitución completa; 400 si falta un campo, sin modificar nada; 404 si no existe |
| Actualizar (`PATCH`) | 22 | conserva lo no enviado; valida lo enviado; 400 sin campos válidos; 404 si no existe |
| Borrar (`DELETE`) | 7 | 204 sin cuerpo; 404 al repetir |
| Listar y filtrar (`GET`) | 71 | búsqueda, filtros, combinaciones, orden, `limit`/`offset`, 400 con parámetros erróneos |
| Resumen (`/stats`) | 12 | coincide con la lista y cambia al crear y borrar |
| Rutas inexistentes | 5 | 404 en JSON |
| Robustez | 3 | el servidor sigue respondiendo |
| Limpieza | 1 | no quedan datos de prueba |

Resultado:

- Primera ejecución: 216 pruebas, 214 correctas y 2 fallos. El agente anotó además 19 casos que el contrato no definía.
- Tras la revisión: 217 pruebas, 217 correctas y 0 fallos.

Qué fue cada fallo y qué se aceptó o rechazó está en [`review-log.md`](review-log.md).

---

# american-style-tester (P2)

| | |
|---|---|
| Función | Tester de caja negra de la API de P2 |
| Herramienta y modelo | Subagente de Claude Code, Claude Opus 5.5 (`claude-opus-5-5`) |
| Fecha | 29 de noviembre de 2026 |
| Dirigido y revisado por | Andrés Karambasis y Rodrigo Nistál |

## Instrucciones

Eres un tester de caja negra. Compruebas que la API en `http://localhost:3000` cumple el contrato del README (desde «Credenciales de demostración» hasta «Ejemplos»), que recibes en un fichero aparte. No leas el código ni la base de datos, no reinicies el servidor, borra al terminar lo que crees y no toques datos ajenos. No des nada por bueno sin ejecutarlo.

Comprueba casos válidos, errores y lo que espera cada rol (sin sesión, dueño, otro usuario y admin):

- registro y login (201, 409, 400, 200 y 401) y middleware de token (401);
- permisos (403 con lo ajeno, el admin puede con todo, el dueño sale del token) y 404;
- validación Zod (completa, parcial, campos desconocidos, bordes y tipos);
- listado `{ page, limit, total, items }` con filtros, orden y paginación, y `/stats` con el mismo alcance.

Cada comprobación imprime `PASS` o `FAIL` con lo esperado y lo obtenido. Al final, los totales, la causa de cada fallo (API, contrato o prueba) y los huecos del contrato.

## Resultado

| Grupo | Pruebas |
|---|---|
| Registro y login | 22 |
| Middleware de token | 33 |
| Permisos y orden de errores | 49 |
| Validación | 47 |
| Listado y `/stats` | 69 |
| Lecturas públicas, rutas inexistentes y robustez | 16 |

- Primera ejecución: 261 pruebas, 259 correctas y 2 fallos.
- Al quitar de la API dos cosas que el enunciado no pide, se retiraron sus 25 pruebas.
- Ejecución final: 236 pruebas, todas correctas.

---

# american-style-ux (P2)

| | |
|---|---|
| Función | Proponer el JSX de una vista del cliente React |
| Herramienta y modelo | Subagente de Claude Code, Claude Opus 5.5 (`claude-opus-5-5`) |
| Fecha | 29 de noviembre de 2026 |
| Dirigido y revisado por | Andrés Karambasis y Rodrigo Nistál |

## Instrucciones

Escribe el componente `ListaHamburguesas` (React 19) para la vista del listado de la carta, solo a partir de esta especificación:

- recibe `items`, `loading`, `error`, `onReload`, `puedeModificar(item)` y `onEliminar(id)`;
- muestra los estados de carga, error con «Reintentar», vacío y éxito;
- en éxito, una tabla semántica con enlace al detalle, precio en euros, vegetariana, categoría y los botones Editar y Eliminar cuando `puedeModificar(item)` lo permita;
- usa `role="status"` y `role="alert"`, y `data-label` en cada celda para la vista móvil;
- usa clases CSS sencillas y textos en español.

Entrega el fichero, tus decisiones de diseño y los supuestos que hayas tomado.

Al integrarlo se revisa la integración, la semántica, los estados y las claves de las listas. El resultado está en `review-log.md`, y el componente en `client/src/components/ListaHamburguesas.jsx`.
