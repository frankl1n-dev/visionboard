import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Port fixe : IndexedDB est lié à l'origine, changer de port ferait « disparaître » le tableau.
  server: { port: 5180, strictPort: true },
  preview: { port: 5180, strictPort: true },
})
