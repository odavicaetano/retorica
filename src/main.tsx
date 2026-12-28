import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './estilos.css'
import { App } from './App'
import { registerSW } from 'virtual:pwa-register'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
if ('serviceWorker' in navigator) try { registerSW({ immediate: true }) } catch { /* sem modo offline aqui */ }
