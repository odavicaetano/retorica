/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Caminhos relativos: o mesmo build funciona em qualquer endereço, inclusive usuario.github.io/repositorio/.
export default defineConfig({
  base: './',
  // Dependências opcionais do jsPDF, não usadas aqui.
  resolve: { alias: Object.fromEntries(['html2canvas', 'dompurify', 'canvg'].map((n) => [n, fileURLToPath(new URL('./src/vazio.ts', import.meta.url))])) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      manifest: {
        id: './', name: 'Retórica', short_name: 'Retórica', description: 'Treinador de voz, dicção e oratória.', lang: 'pt-BR',
        start_url: './', scope: './', display: 'standalone', background_color: '#F5F5F5', theme_color: '#F5F5F5', categories: ['education'],
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,woff2,ttf}'],
        globIgnores: ['vosk/**'],
        // O reconhecedor entra no cache só para quem o usa. O modelo já fica em IndexedDB.
        runtimeCaching: [{ urlPattern: /\/vosk\/vosk-worker\.js$/, handler: 'StaleWhileRevalidate', options: { cacheName: 'retorica-vosk' } }],
      },
    }),
  ],
  test: { include: ['testes/**/*.test.ts'] },
})
