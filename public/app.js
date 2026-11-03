// Nombres: Andrés Karambasis · Rodrigo Nistál

/*
  public/app.js — cliente de la API de hamburguesas

  La página no se recarga nunca: se pide a la API con fetch y se vuelve
  a pintar solo la parte que cambia.

  OJO: fetch solo falla si no hay conexión. Un 404 o un 500 llegan como
  una respuesta normal, así que hay que comprobar response.ok.
*/

const API = "/hamburguesas";

const CATEGORIAS = {
  clasica: "Clásica",
  pollo: "Pollo",
  vegetal: "Vegetal",
  especial: "Especial",
};

const CAMPOS = ["nombre", "precio", "categoria", "vegetariana"];

// --- elementos de la página --------------------------------------------
const form = document.querySelector("#form-hamburguesa");
const tituloFormulario = document.querySelector("#titulo-formulario");
const botonGuardar = document.querySelector("#boton-guardar");
const botonCancelar = document.querySelector("#boton-cancelar");
const errorFormulario = document.querySelector("#error-formulario");

const formFiltros = document.querySelector("#form-filtros");
const inputBuscar = document.querySelector("#buscar");
const filtroCategoria = document.querySelector("#filtro-categoria");

const estadoCarga = document.querySelector("#estado-carga");
const mensajeError = document.querySelector("#mensaje-error");
const cuerpoTabla = document.querySelector("#lista-hamburguesas");
const tablaContenedor = document.querySelector(".tabla-contenedor");
const listaVacia = document.querySelector("#lista-vacia");

// Id de la hamburguesa que se está editando, o null si se está creando.
let editandoId = null;


// =====================================================================
// 1. Peticiones a la API
// =====================================================================

// Todas las peticiones pasan por aquí. Muestra "Cargando…", hace la
// petición y, si la respuesta no es correcta, lanza un error con el
// código de estado y el cuerpo para que quien llama decida qué hacer.
async function pedir(url, opciones = {}) {
  estadoCarga.hidden = false;

  try {
    let response;
    try {
      response = await fetch(url, opciones);
    } catch {
      // Solo entra aquí si no se ha podido conectar con el servidor.
      throw { status: 0, body: null };
    }

    // Un 204 (después de borrar) no trae cuerpo.
    const body = response.status === 204 ? null : await response.json();

    if (!response.ok) {
      throw { status: response.status, body: body };
    }
    return body;
  } finally {
    // finally se ejecuta siempre, haya ido bien o mal.
    estadoCarga.hidden = true;
  }
}

function enviarJSON(metodo, url, datos) {
  return pedir(url, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
}

// Convierte un error de pedir() en un mensaje que se pueda leer.
function textoDeError(error) {
  if (error.status === 0) return "No se pudo conectar con el servidor.";
  if (error.status === 404) return "Esa hamburguesa ya no existe.";
  if (error.status >= 500) return "El servidor ha tenido un problema. Inténtalo de nuevo.";
  return "Ha ocurrido un error.";
}

function mostrarError(texto) {
  mensajeError.textContent = texto;
  mensajeError.hidden = false;
}


// =====================================================================
// 2. Listado
// =====================================================================

// Construye la URL con el buscador y el filtro. El filtrado lo hace el
// servidor; aquí solo se arma la consulta, por ejemplo:
//   /hamburguesas?search=chi&categoria=pollo
function construirConsulta() {
  const params = new URLSearchParams();

  const texto = inputBuscar.value.trim();
  if (texto !== "") {
    params.set("search", texto);
  }
  if (filtroCategoria.value !== "") {
    params.set("categoria", filtroCategoria.value);
  }

  return `${API}?${params.toString()}`;
}

// Crea una celda. data-label guarda el nombre de la columna: en móvil,
// donde la tabla se ve como tarjetas, el CSS lo muestra delante del dato.
function crearCelda(etiqueta, texto) {
  const td = document.createElement("td");
  td.dataset.label = etiqueta;
  td.textContent = texto;
  return td;
}

// Crea la fila de una hamburguesa. Se usa textContent (y no innerHTML)
// para que un nombre con código HTML se muestre como texto y no se ejecute.
function crearFila(h) {
  const tr = document.createElement("tr");

  tr.append(
    crearCelda("Nombre", h.nombre),
    crearCelda("Precio", `${h.precio.toFixed(2)} €`),
    crearCelda("Categoría", CATEGORIAS[h.categoria]),
    crearCelda("Vegetariana", h.vegetariana ? "Sí" : "No"),
  );

  const editar = document.createElement("button");
  editar.type = "button";
  editar.className = "secundario";
  editar.textContent = "Editar";
  editar.addEventListener("click", () => empezarEdicion(h));

  const borrar = document.createElement("button");
  borrar.type = "button";
  borrar.className = "peligro";
  borrar.textContent = "Eliminar";
  borrar.addEventListener("click", () => eliminar(h));

  // Los botones van dentro de un div: si el display: flex se pusiera en
  // la propia celda, dejaría de comportarse como celda de tabla.
  const acciones = document.createElement("div");
  acciones.className = "acciones";
  acciones.append(editar, borrar);

  const celdaAcciones = document.createElement("td");
  celdaAcciones.append(acciones);
  tr.append(celdaAcciones);

  return tr;
}

function pintarLista(hamburguesas) {
  cuerpoTabla.replaceChildren(...hamburguesas.map(crearFila));

  const vacia = hamburguesas.length === 0;
  tablaContenedor.hidden = vacia;
  listaVacia.hidden = !vacia;

  if (vacia) {
    const hayFiltros = inputBuscar.value.trim() !== "" || filtroCategoria.value !== "";
    listaVacia.textContent = hayFiltros
      ? "Ninguna hamburguesa coincide con la búsqueda."
      : "La carta está vacía. Añade la primera hamburguesa con el formulario.";
  }
}

async function cargarLista() {
  try {
    const hamburguesas = await pedir(construirConsulta());
    mensajeError.hidden = true;
    pintarLista(hamburguesas);
  } catch (error) {
    mostrarError(`No se pudo cargar la carta. ${textoDeError(error)}`);
  }
}


// =====================================================================
// 3. Validación en el cliente
// =====================================================================
// Son las mismas reglas que en el servidor. Sirven para avisar al momento,
// pero quien decide es siempre la API.

function leerFormulario() {
  return {
    nombre: form.nombre.value.trim(),
    precio: Number(form.precio.value),
    categoria: form.categoria.value,
    vegetariana: form.vegetariana.checked,
  };
}

function validarEnCliente(datos) {
  const errores = [];

  if (datos.nombre.length < 2 || datos.nombre.length > 60) {
    errores.push({ field: "nombre", message: "El nombre debe tener entre 2 y 60 caracteres." });
  }

  // Un campo vacío da 0 al convertirlo con Number, así que también
  // queda fuera del rango.
  if (datos.precio < 1 || datos.precio > 50) {
    errores.push({ field: "precio", message: "El precio debe estar entre 1 y 50 €." });
  }

  if (CATEGORIAS[datos.categoria] === undefined) {
    errores.push({ field: "categoria", message: "Elige una categoría." });
  }

  // vegetariana sale de una casilla: siempre es true o false.
  return errores;
}

function limpiarErrores() {
  for (const campo of CAMPOS) {
    document.querySelector(`#error-${campo}`).textContent = "";
  }
  errorFormulario.textContent = "";
  errorFormulario.hidden = true;
}

// Pone cada error junto a su campo. Los que no son de un campo concreto
// (por ejemplo, field: "body") van al mensaje general del formulario.
function mostrarErrores(errores) {
  limpiarErrores();

  for (const error of errores) {
    if (CAMPOS.includes(error.field)) {
      document.querySelector(`#error-${error.field}`).textContent = error.message;
    } else {
      errorFormulario.textContent = error.message;
      errorFormulario.hidden = false;
    }
  }
}


// =====================================================================
// 4. Crear, editar y eliminar
// =====================================================================

function modoCrear() {
  editandoId = null;
  form.reset();
  limpiarErrores();
  tituloFormulario.textContent = "Nueva hamburguesa";
  botonGuardar.textContent = "Añadir hamburguesa";
  botonCancelar.hidden = true;
}

function empezarEdicion(h) {
  editandoId = h.id;
  limpiarErrores();

  form.nombre.value = h.nombre;
  form.precio.value = h.precio;
  form.categoria.value = h.categoria;
  form.vegetariana.checked = h.vegetariana;

  tituloFormulario.textContent = `Editar ${h.nombre}`;
  botonGuardar.textContent = "Guardar cambios";
  botonCancelar.hidden = false;

  // En móvil el formulario está debajo de la carta: se baja hasta él.
  form.scrollIntoView();
}

async function guardar(evento) {
  evento.preventDefault(); // que el formulario no recargue la página
  mensajeError.hidden = true;

  const datos = leerFormulario();
  const errores = validarEnCliente(datos);
  if (errores.length > 0) {
    mostrarErrores(errores);
    return;
  }

  try {
    if (editandoId === null) {
      await enviarJSON("POST", API, datos);
    } else {
      // El formulario siempre tiene los cuatro campos, así que editar
      // usa PUT: sustituye la hamburguesa entera.
      await enviarJSON("PUT", `${API}/${editandoId}`, datos);
    }
    modoCrear();
    await cargarLista();
  } catch (error) {
    if (error.status === 400) {
      // Errores de validación del servidor: junto a cada campo.
      mostrarErrores(error.body.errors);
    } else {
      mostrarError(textoDeError(error));
    }
  }
}

async function eliminar(h) {
  if (!confirm(`¿Eliminar ${h.nombre} de la carta?`)) {
    return;
  }

  try {
    await pedir(`${API}/${h.id}`, { method: "DELETE" });
    if (editandoId === h.id) {
      modoCrear();
    }
  } catch (error) {
    mostrarError(textoDeError(error));
  }
  await cargarLista();
}


// =====================================================================
// 5. Eventos
// =====================================================================

form.addEventListener("submit", guardar);
botonCancelar.addEventListener("click", modoCrear);

// El buscador busca al pulsar "Buscar" o Intro.
formFiltros.addEventListener("submit", (evento) => {
  evento.preventDefault();
  cargarLista();
});

// El filtro de categoría se aplica en cuanto se cambia.
filtroCategoria.addEventListener("change", cargarLista);

cargarLista();
