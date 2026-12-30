import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        id: '/',
        name: 'Vision board',
        short_name: 'Vision board',
        description: 'Tableau de visualisation personnel',
        lang: 'fr',
        display: 'standalone',
        background_color: '#f3f5f4',
        theme_color: '#ffffff',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'] },
    }),
  ],
  // IndexedDB est lié au port. L'application utilisée au quotidien est sur 5180 ;
  // le mode dev a le sien pour ne toucher ni aux vraies données ni au cache hors connexion.
  preview: { port: 5180, strictPort: true },
  server: { port: 5181, strictPort: true },
})
