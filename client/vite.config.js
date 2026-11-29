// Nombres: Andrés Karambasis y Rodrigo Nistál

// Configuración de Vite. El proxy reenvía las peticiones que empiezan por
// /api a la API en el puerto 3000 y les quita ese prefijo. El navegador
// solo habla con Vite, así que no hace falta configurar CORS en la API.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
