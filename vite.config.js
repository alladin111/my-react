import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // loadEnv читает .env и .env.local в процессе Vite (Node.js).
  // Переменные без префикса VITE_ не попадают в браузерный бандл.
  const env = loadEnv(mode, process.cwd(), '')
  const backendUrl = env.BACKEND_URL || 'http://localhost:3000'
  const apiKey = env.API_KEY || ''

  return {
    plugins: [react()],
    server: {
      proxy: {
        // Браузер обращается к тому же origin (/api), а Vite добавляет
        // секретный ключ только на стороне dev-сервера.
        '/api': {
          target: backendUrl,
          changeOrigin: true,
          ...(apiKey ? { headers: { 'x-api-key': apiKey } } : {}),
        },
      },
    },
  }
})
