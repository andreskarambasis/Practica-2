// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Cabecera, rutas y pie.
  Las rutas de crear y editar van dentro de <Protegida>: sin sesión,
  redirige a la página de login.
*/

import { Link, Navigate, Route, Routes } from "react-router";
import { useAuth } from "./AuthContext";
import ListaPage from "./pages/ListaPage";
import DetallePage from "./pages/DetallePage";
import FormularioPage from "./pages/FormularioPage";
import LoginPage from "./pages/LoginPage";
import NoEncontradaPage from "./pages/NoEncontradaPage";

function Protegida({ children }) {
  const { isLoggedIn } = useAuth();
  if (!isLoggedIn) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const { isLoggedIn, signOut } = useAuth();

  return (
    <>
      <header>
        <h1>
          <Link to="/">American Style</Link>
        </h1>
        <nav aria-label="Navegación principal">
          <ul>
            <li><Link to="/">Carta</Link></li>
            {isLoggedIn && <li><Link to="/nueva">Nueva hamburguesa</Link></li>}
            <li>
              {isLoggedIn ? (
                <button type="button" onClick={signOut}>
                  Salir
                </button>
              ) : (
                <Link to="/login">Entrar</Link>
              )}
            </li>
          </ul>
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<ListaPage />} />
          <Route path="/hamburguesas/:id" element={<DetallePage />} />
          <Route path="/nueva" element={<Protegida><FormularioPage /></Protegida>} />
          <Route path="/hamburguesas/:id/editar" element={<Protegida><FormularioPage /></Protegida>} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<NoEncontradaPage />} />
        </Routes>
      </main>

      <footer>
        <p>American Style · Práctica 2 · Andrés Karambasis y Rodrigo Nistál</p>
      </footer>
    </>
  );
}
