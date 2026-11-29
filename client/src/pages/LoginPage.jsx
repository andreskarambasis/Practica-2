// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Inicio de sesión.
  Si la API responde 401, se muestra el error de credenciales.
*/

import { useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { mensajeError } from "../api";
import { useAuth } from "../AuthContext";

export default function LoginPage() {
  const { isLoggedIn, signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  if (isLoggedIn) return <Navigate to="/" replace />;

  async function entrar(evento) {
    evento.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await signIn(email, password);
      navigate("/");
    } catch (err) {
      setError(mensajeError(err)); // con un 401 muestra el error de credenciales
      setEnviando(false);
    }
  }

  return (
    <section>
      <h2>Entrar</h2>
      <form className="formulario" onSubmit={entrar} noValidate>
        <p className="campo">
          <label htmlFor="email">Correo</label>
          <input type="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
        </p>
        <p className="campo">
          <label htmlFor="password">Contraseña</label>
          <input type="password" id="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </p>
        {error && <p className="error-formulario" role="alert">{error}</p>}
        <p className="acciones-formulario">
          <button type="submit" disabled={enviando}>{enviando ? "Entrando…" : "Entrar"}</button>
        </p>
      </form>
    </section>
  );
}
