import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'firebase',
              test: /node_modules\/(?:@firebase|firebase)\//,
            },
            {
              name: 'react',
              test: /node_modules\/(?:react|react-dom|scheduler)\//,
            },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: 'script',
      manifest: {
        name: 'Bellota Royale',
        short_name: 'Bellota',
        lang: 'es',
        display: 'standalone',
        background_color: '#192645',
        theme_color: '#192645',
        icons: [192, 512].map((size) => ({
          src: '/icon' + size + '.png',
          sizes: size + 'x' + size,
          type: 'image/png',
        })),
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 7000000,
        globPatterns: ['**/*.{html,js,css,webp,png,woff2,svg,wav,webmanifest}'],
        cleanupOutdatedCaches: true,
        skipWaiting: false,
        clientsClaim: false,
      },
    }),
  ],
})
