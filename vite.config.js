import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves from /<repo>/ ; set VITE_BASE in CI (see .github/workflows/deploy.yml).
const base = process.env.VITE_BASE || '/';

export default defineConfig({
  base,
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icons/*.png', 'bank/manifest.json'],
      manifest: {
        name: 'Lumo Learn',
        short_name: 'Lumo',
        description: 'Daily brain-building practice with a buddy that grows as you learn.',
        theme_color: '#6d28d9',
        background_color: '#f5f3ff',
        display: 'standalone',
        orientation: 'any',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        runtimeCaching: [
          {
            // question bank: cache-first so practice works offline; revalidate in the background
            urlPattern: ({ url }) => url.pathname.includes('/bank/') && url.pathname.endsWith('.json'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'lumo-bank', expiration: { maxEntries: 24 } },
          },
        ],
        navigateFallback: 'index.html',
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
  build: { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 700 },
  server: { port: 5173 },
  test: { environment: 'node', include: ['src/**/*.test.{js,jsx}', 'workers/**/*.test.js'] },
});
