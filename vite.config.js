import { defineConfig } from 'vite';

export default defineConfig({
  // Rutas relativas: los assets funcionan tanto en local como en
  // https://usuario.github.io/nombre-del-repositorio/ sin tocar el HTML.
  base: './',
  test: {
    environment: 'jsdom',
  },
});
