// Nombres: Andrés Karambasis y Rodrigo Nistál

/*
  Estado de la sesión, compartido por toda la app.

  El token se guarda en localStorage, así que al recargar la página se
  lee de ahí y la sesión se recupera. signIn llama a la API y guarda el
  token, y signOut lo borra.
*/

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { CLAVE_TOKEN, login, setAlCaducarSesion } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(CLAVE_TOKEN));

  async function signIn(email, password) {
    const datos = await login(email, password); // lanza error si es 401
    localStorage.setItem(CLAVE_TOKEN, datos.token);
    setToken(datos.token);
  }

  const signOut = useCallback(() => {
    localStorage.removeItem(CLAVE_TOKEN);
    setToken(null);
  }, []);

  // Si la API responde 401 a una petición con token, se cierra la sesión.
  useEffect(() => {
    setAlCaducarSesion(signOut);
  }, [signOut]);

  const valor = { isLoggedIn: Boolean(token), signIn, signOut };
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
