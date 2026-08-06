import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  // Rutas relativas: así el build funciona sin importar si la app
  // vive en la raíz de un dominio (Vercel) o en una subcarpeta
  // como GitHub Pages (usuario.github.io/nombre-repo/).
  base: './',
  build: {
    outDir: 'dist'
  },
  server: {
    port: 5173,
    open: true
  }
});
