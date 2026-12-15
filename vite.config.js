import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// During `npm run dev`, API and uploaded-image requests go to the local
// backend started with `npm run dev:api` (port 8787).
const backend = { target: 'http://localhost:8787', changeOrigin: false }

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: true,
    proxy: { '/api': backend, '/media': backend },
  },
  preview: {
    allowedHosts: true,
  },
})
