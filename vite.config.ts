import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import legacy from '@vitejs/plugin-legacy'

// No GitHub Pages o site fica em /<nome-do-repo>/; o workflow define
// VITE_BASE_PATH. Localmente a base é '/'.
export default defineConfig({
  plugins: [
    react(),
    // Navegadores antigos de TV (LG webOS velho) não entendem módulos ES:
    // gera também um bundle legado (nomodule) transpilado com polyfills.
    legacy({ targets: ['chrome >= 38'] }),
  ],
  base: process.env.VITE_BASE_PATH || '/',
})
