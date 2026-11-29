// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Formulario para crear o editar una hamburguesa.
  Es una ruta protegida: solo se ve con sesión iniciada.

  No valida en el navegador: envía los datos y, si la API responde 400,
  muestra cada incidencia de Zod debajo de su campo.
*/

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { createHamburguesa, erroresPorCampo, getHamburguesa, mensajeError, updateHamburguesa } from "../api";
import { useFetch } from "../hooks/useFetch";

const VACIO = { nombre: "", precio: "", categoria: "", vegetariana: false };

export default function FormularioPage() {
  const { id } = useParams(); // undefined en /nueva
  const editando = id !== undefined;
  const navigate = useNavigate();

  // Al editar, se cargan los datos actuales con el mismo hook.
  const actual = useFetch(() => (editando ? getHamburguesa(id) : Promise.resolve(null)), [id]);

  const [form, setForm] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [enviando, setEnviando] = useState(false);

  // Cuando llegan los datos actuales, rellenan el formulario.
  useEffect(() => {
    if (actual.data) {
      const { nombre, precio, categoria, vegetariana } = actual.data;
      setForm({ nombre, precio: String(precio), categoria, vegetariana });
    }
  }, [actual.data]);

  function cambiar(evento) {
    const { name, type, value, checked } = evento.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  }

  async function guardar(evento) {
    evento.preventDefault();
    setEnviando(true);
    setErrores({});
    setErrorGeneral(null);

    // Los campos vacíos no se envían, así la API responde que son obligatorios.
    const datos = {
      nombre: form.nombre,
      precio: form.precio === "" ? undefined : Number(form.precio),
      categoria: form.categoria === "" ? undefined : form.categoria,
      vegetariana: form.vegetariana,
    };

    try {
      const guardada = editando ? await updateHamburguesa(id, datos) : await createHamburguesa(datos);
      navigate(`/hamburguesas/${guardada.id}`);
    } catch (err) {
      const porCampo = erroresPorCampo(err);
      if (Object.keys(porCampo).length > 0) setErrores(porCampo);
      else setErrorGeneral(mensajeError(err)); // por ejemplo 403 o 404
    } finally {
      setEnviando(false);
    }
  }

  if (editando && actual.loading) return <p className="estado estado-carga" role="status">Cargando…</p>;
  if (editando && actual.error) {
    return (
      <div className="estado estado-error" role="alert">
        <p>{actual.error}</p>
        <button type="button" className="boton" onClick={actual.reload}>Reintentar</button>
      </div>
    );
  }

  return (
    <section>
      <Link to={editando ? `/hamburguesas/${id}` : "/"} className="volver">← Volver</Link>
      <h2>{editando ? "Editar hamburguesa" : "Nueva hamburguesa"}</h2>

      <form className="formulario" onSubmit={guardar} noValidate>
        <p className="campo">
          <label htmlFor="nombre">Nombre</label>
          <input type="text" id="nombre" name="nombre" value={form.nombre} onChange={cambiar} />
          {errores.nombre && <span className="error-campo" id="error-nombre">{errores.nombre}</span>}
        </p>

        <p className="campo">
          <label htmlFor="precio">Precio (€)</label>
          <input type="number" id="precio" name="precio" step="0.01" value={form.precio} onChange={cambiar} />
          {errores.precio && <span className="error-campo" id="error-precio">{errores.precio}</span>}
        </p>

        <p className="campo">
          <label htmlFor="categoria">Categoría</label>
          <select id="categoria" name="categoria" value={form.categoria} onChange={cambiar}>
            <option value="">Elige una categoría</option>
            <option value="clasica">Clásica</option>
            <option value="pollo">Pollo</option>
            <option value="vegetal">Vegetal</option>
            <option value="especial">Especial</option>
          </select>
          {errores.categoria && <span className="error-campo" id="error-categoria">{errores.categoria}</span>}
        </p>

        <p className="campo campo-check">
          <input type="checkbox" id="vegetariana" name="vegetariana" checked={form.vegetariana} onChange={cambiar} />
          <label htmlFor="vegetariana">Vegetariana</label>
          {errores.vegetariana && <span className="error-campo" id="error-vegetariana">{errores.vegetariana}</span>}
        </p>

        {(errorGeneral || errores.body) && (
          <p className="error-formulario" role="alert">{errorGeneral || errores.body}</p>
        )}

        <p className="acciones-formulario">
          <button type="submit" disabled={enviando}>{enviando ? "Guardando…" : "Guardar"}</button>
        </p>
      </form>
    </section>
  );
}
