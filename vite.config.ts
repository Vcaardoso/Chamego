
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Chamego',
        short_name: 'Chamego',
        description: 'Um cantinho especial feito com amor.',
        theme_color: '#f8d9e9',
        background_color: '#fff5fa',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',

icons: [
  {
    src: '/chamego-192.png',
    sizes: '192x192',
    type: 'image/png',
    purpose: 'any',
  },
  {
    src: '/chamego-512.png',
    sizes: '512x512',
    type: 'image/png',
    purpose: 'any',
  },
],

      },
    }),
  ],
})
