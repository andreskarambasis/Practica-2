// Nombres: Andrés Karambasis · Rodrigo Nistál

/*
  src/data/store.js — almacenamiento en memoria

  Es la ÚNICA parte del proyecto que conoce dónde viven los datos.
  El controlador solo llama a estas seis funciones; si mañana los datos
  pasan a una base de datos, se reescribe este fichero manteniendo los
  mismos nombres y nada más cambia.

  Las funciones devuelven COPIAS de los objetos: así nadie de fuera puede
  modificar el array por accidente sin pasar por el almacén.
*/

let hamburguesas = [
  { id: 1, nombre: "Classic Burger", precio: 9.9, vegetariana: false, categoria: "clasica" },
  { id: 2, nombre: "Spicy BBQ", precio: 11.2, vegetariana: false, categoria: "especial" },
  { id: 3, nombre: "Crispy Chicken", precio: 10.5, vegetariana: false, categoria: "pollo" },
  { id: 4, nombre: "Garden Veggie", precio: 9.5, vegetariana: true, categoria: "vegetal" },
  { id: 5, nombre: "Double Cheese", precio: 12.5, vegetariana: false, categoria: "clasica" },
  { id: 6, nombre: "Halloumi Grill", precio: 11.9, vegetariana: true, categoria: "vegetal" },
];

let nextId = 7;

const copiar = (h) => ({ ...h });

// Devuelve la lista aplicando filtros, orden y ventana.
// criterios = { search, vegetariana, categoria, sort, order, limit, offset }
// Todos son opcionales y ya llegan validados desde el controlador.
function findAll(criterios = {}) {
  let resultado = hamburguesas;

  if (criterios.search !== undefined) {
    const texto = criterios.search.toLowerCase();
    resultado = resultado.filter((h) => h.nombre.toLowerCase().includes(texto));
  }

  if (criterios.vegetariana !== undefined) {
    resultado = resultado.filter((h) => h.vegetariana === criterios.vegetariana);
  }

  if (criterios.categoria !== undefined) {
    resultado = resultado.filter((h) => h.categoria === criterios.categoria);
  }

  // filter() ya crea un array nuevo, pero si no hubo filtros "resultado"
  // sigue siendo el array original: se copia antes de ordenar para no
  // reordenar los datos guardados.
  resultado = [...resultado];

  const campo = criterios.sort || "id";
  const sentido = criterios.order === "desc" ? -1 : 1;

  resultado.sort((a, b) => {
    let comparacion;
    if (typeof a[campo] === "string") {
      // localeCompare ordena como un diccionario español: "Ácida" va
      // antes que "Beta" y las mayúsculas no cuentan. Con < y > el orden
      // seguiría el código de cada carácter y las tildes irían al final.
      comparacion = a[campo].localeCompare(b[campo], "es", { sensitivity: "base" });
    } else {
      comparacion = a[campo] - b[campo];
    }
    if (comparacion !== 0) return comparacion * sentido;
    return a.id - b.id; // desempate por id, siempre ascendente
  });

  const offset = criterios.offset || 0;
  const fin = criterios.limit !== undefined ? offset + criterios.limit : undefined;

  return resultado.slice(offset, fin).map(copiar);
}

function findById(id) {
  const encontrada = hamburguesas.find((h) => h.id === id);
  return encontrada ? copiar(encontrada) : null;
}

// datos ya validado y sin id: el id lo pone siempre el servidor.
function create(datos) {
  const nueva = { id: nextId, ...datos };
  nextId++;
  hamburguesas.push(nueva);
  return copiar(nueva);
}

// Sustituye por completo (PUT). Devuelve null si no existe.
function replace(id, datos) {
  const indice = hamburguesas.findIndex((h) => h.id === id);
  if (indice === -1) return null;
  hamburguesas[indice] = { id, ...datos };
  return copiar(hamburguesas[indice]);
}

// Mezcla solo los campos recibidos (PATCH). Devuelve null si no existe.
function update(id, cambios) {
  const indice = hamburguesas.findIndex((h) => h.id === id);
  if (indice === -1) return null;
  hamburguesas[indice] = { ...hamburguesas[indice], ...cambios, id };
  return copiar(hamburguesas[indice]);
}

// Devuelve true si se ha borrado y false si no existía.
function remove(id) {
  const indice = hamburguesas.findIndex((h) => h.id === id);
  if (indice === -1) return false;
  hamburguesas.splice(indice, 1);
  return true;
}

module.exports = { findAll, findById, create, replace, update, remove };
