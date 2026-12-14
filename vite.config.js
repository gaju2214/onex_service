import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Vercel serves public/jalgaonmarket/index.html at /jalgaonmarket; make the
// local dev server do the same.
const jalgaonMarket = () => ({
  name: 'jalgaonmarket-route',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      req.url = req.url.replace(/^\/jalgaonmarket\/?(?=\?|$)/, '/jalgaonmarket/index.html')
      next()
    })
  },
})

export default defineConfig({
  plugins: [ jalgaonMarket(), react(),
    tailwindcss(),
  ],
})
