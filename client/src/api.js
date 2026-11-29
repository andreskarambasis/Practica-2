// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Todas las peticiones a la API pasan por aquí.

  La dirección base es /api, que Vite reenvía a la API en el puerto 3000.
  Antes de cada petición, si hay un token guardado, se añade en la
  cabecera Authorization. Después de cada respuesta, axios ya da error con
  cualquier código que no sea 2xx. Si una petición que llevaba token
  recibe un 401, se cierra la sesión. El login no lleva token, así que su
  401 no cierra nada y el formulario muestra el error.
*/

import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api" });

export const CLAVE_TOKEN = "american-style-token";

// AuthContext registra aquí qué hacer ante un 401 (cerrar la sesión).
let alCaducarSesion = () => {};
export function setAlCaducarSesion(funcion) {
  alCaducarSesion = funcion;
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(CLAVE_TOKEN);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    const llevabaToken = Boolean(error.config?.headers?.Authorization);
    if (error.response?.status === 401 && llevabaToken) {
      alCaducarSesion();
    }
    return Promise.reject(error);
  }
);

// Convierte un error de axios en un texto para mostrar.
export function mensajeError(error) {
  const datos = error.response?.data;
  if (datos?.error) return datos.error;
  if (datos?.errors) return datos.errors.map((e) => e.message).join(" ");
  if (error.response) return `Error ${error.response.status}.`;
  return "No se pudo conectar con la API. ¿Está arrancada?";
}

// Pasa los errores de Zod de un 400 a un objeto con un mensaje por campo.
export function erroresPorCampo(error) {
  const lista = error.response?.status === 400 ? error.response.data?.errors ?? [] : [];
  const resultado = {};
  for (const { field, message } of lista) {
    if (!resultado[field]) resultado[field] = message;
  }
  return resultado;
}

// ---------- Funciones de cada endpoint ----------

export async function login(email, password) {
  const { data } = await api.post("/auth/login", { email, password });
  return data; // contiene el token
}

export async function getHamburguesas(params) {
  const { data } = await api.get("/hamburguesas", { params });
  return data; // página, límite, total y elementos
}

export async function getHamburguesa(id) {
  const { data } = await api.get(`/hamburguesas/${id}`);
  return data;
}

export async function createHamburguesa(datos) {
  const { data } = await api.post("/hamburguesas", datos);
  return data;
}

export async function updateHamburguesa(id, datos) {
  const { data } = await api.put(`/hamburguesas/${id}`, datos);
  return data;
}

export async function deleteHamburguesa(id) {
  await api.delete(`/hamburguesas/${id}`);
}
