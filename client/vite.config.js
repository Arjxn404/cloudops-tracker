import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Forward API calls to the Express server during development,
    // so the browser only ever talks to one origin.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})
