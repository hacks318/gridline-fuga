import { defineConfig } from 'vite';

// base './' permite publicar o build em qualquer subpasta (ex.: GitHub Pages
// em hacks318.github.io/gridline-fuga/) sem quebrar os caminhos dos assets.
export default defineConfig({
  base: './',
});
