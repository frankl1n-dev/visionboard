import '@fontsource-variable/caveat'
import '@fontsource-variable/figtree'
import '@fontsource-variable/newsreader'
import '@fontsource/abril-fatface'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App.tsx'
import './index.css'

// Hors connexion, et rechargement automatique quand une nouvelle version est prête.
registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
