import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In dev, the React app runs on Vite's server (5173) and proxies /api to the
// Express backend (3001). In production the backend serves the built files,
// so no proxy is needed there.
export default defineConfig({
  // VITE_BASE='./' for a GitHub Pages project site (served from /<repo>/).
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
  build: {
    outDir: 'dist',
  },
})
