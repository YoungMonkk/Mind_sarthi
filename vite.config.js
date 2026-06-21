import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const convexSiteUrl = env.VITE_CONVEX_SITE_URL

  const convexProxy = convexSiteUrl
    ? {
        '/signup': { target: convexSiteUrl, changeOrigin: true },
        '/login': { target: convexSiteUrl, changeOrigin: true },
        '/dashboard': { target: convexSiteUrl, changeOrigin: true },
        '/dashboard-bootstrap': { target: convexSiteUrl, changeOrigin: true },
        '/user': { target: convexSiteUrl, changeOrigin: true },
        '/assessment': { target: convexSiteUrl, changeOrigin: true },
        '/daily-progress': { target: convexSiteUrl, changeOrigin: true },
        '/mark-task': { target: convexSiteUrl, changeOrigin: true },
        '/convex-health': { target: convexSiteUrl, changeOrigin: true },
      }
    : {}

  return {
    plugins: [react()],
    server: {
      proxy: {
        ...convexProxy,
        '/api': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: true,
        },
        '/nearby-doctors': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: true,
        },
        '/socket.io': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: true,
          ws: true,
        },
      },
    },
  }
})
