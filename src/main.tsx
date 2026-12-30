import '@fontsource-variable/caveat'
import '@fontsource-variable/figtree'
import '@fontsource-variable/newsreader'
import '@fontsource/abril-fatface'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
