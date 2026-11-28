import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * En desarrollo, Vite reenvia todo lo que empieza con /api al backend de Spring
 * Boot. Para el navegador el frontend y la API quedan en el mismo origen
 * (localhost:5173), asi la cookie de renovacion SameSite=Strict viaja sin
 * problemas y no hace falta CORS para el uso normal.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: false
      }
    }
  }
});
