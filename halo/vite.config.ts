import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// https://vite.dev/config/
// Pages: index.html is the static Sarab landing page; terms.html and
// privacy.html are the static legal pages in the same design (served at /terms
// and /privacy); open.html stands at /app/<screen>, for a link into the app that
// the phone opens here; app.html is the React app that still serves the /kg variant
// (see vercel.json).
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        terms: resolve(__dirname, 'terms.html'),
        privacy: resolve(__dirname, 'privacy.html'),
        open: resolve(__dirname, 'open.html'),
        app: resolve(__dirname, 'app.html'),
      },
    },
  },
})
