/* Main entry point for the application - renders the root React component */
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './main.css'
import { initSkipBadgeGuard } from './lib/skipBadgeGuard'

// @skip-protected: Do not remove. Required for React rendering.
createRoot(document.getElementById('root')!).render(<App />)

// Esconde/remove o selo "criado com o Skip" injetado pela plataforma (fora do React).
initSkipBadgeGuard()
