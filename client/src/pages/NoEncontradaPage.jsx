// Nombres: Andrés Karambasis y Rodrigo Nistál

// Cualquier ruta que no existe.
import { Link } from "react-router";

export default function NoEncontradaPage() {
  return (
    <section>
      <h2>Página no encontrada</h2>
      <p>Esta página no está en la carta.</p>
      <Link to="/" className="boton">Volver a la carta</Link>
    </section>
  );
}
