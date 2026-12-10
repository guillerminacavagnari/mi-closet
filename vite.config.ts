import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// En GitHub Pages la app vive en /mi-closet/ (se define en el workflow)
const base = process.env.BASE_PATH ?? '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Mi Closet',
        short_name: 'Mi Closet',
        description: 'Tu armario digital con muñeca y outfits',
        lang: 'es',
        theme_color: '#ffd6e8',
        background_color: '#fff6fb',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        // aparece "Mi Closet" al tocar "Compartir" en Pinterest, tiendas, etc. (Android)
        share_target: {
          action: base,
          method: 'GET',
          params: { title: 'title', text: 'text', url: 'url' },
        },
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // no cachear el modelo de recorte ni archivos grandes de onnx
        globIgnores: ['**/ort*', '**/*.onnx'],
      },
    }),
  ],
})
