import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { handleWeatherRequest, type WeatherSnapshot } from './api/weather.ts'
import { handleOutfitRequest } from './api/outfit.ts'
import { handleDetailsRequest } from './api/details.ts'

/** Dev-only placeholder matching the Figma homepage. Never used in production. */
const SAMPLE_WEATHER: WeatherSnapshot = {
  locationLabel: 'New York, NY 10010', zip: '10010',
  temperatureF: 59, feelsLikeF: 57, highF: 62, lowF: 51,
  kind: 'clouds', isNight: false, description: 'overcast clouds', windSpeed: 8,
  precipitationChance: 0.1, precipitationStartHour: null,
  hourly: [
    { hour: 15, temperatureF: 60, kind: 'clouds', isNight: false, precipitationChance: 0 },
    { hour: 18, temperatureF: 57, kind: 'clouds', isNight: false, precipitationChance: 0.1 },
    { hour: 21, temperatureF: 54, kind: 'rain', isNight: false, precipitationChance: 0.4 },
    { hour: 0, temperatureF: 52, kind: 'clouds', isNight: false, precipitationChance: 0.2 },
    { hour: 3, temperatureF: 51, kind: 'clear', isNight: false, precipitationChance: 0 },
  ],
}

/** Serves /api/weather, /api/outfit and /api/details during `npm run dev`, the same way Vercel does in production. */
function localApi(apiKey: string | undefined, gemini: { key?: string; model?: string }): Plugin {
  return {
    name: 'ease-local-api',
    configureServer(server) {
      server.middlewares.use('/api/weather', async (req, res) => {
        if (!apiKey) {
          // No key yet: serve the wireframe's sample data so the UI can be developed.
          server.config.logger.warn('[ease] OPENWEATHER_API_KEY not set in .env.local — serving SAMPLE weather')
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(SAMPLE_WEATHER))
          return
        }
        const response = await handleWeatherRequest(new URL(req.originalUrl ?? req.url ?? '', 'http://localhost'), apiKey)
        res.statusCode = response.status
        res.setHeader('Content-Type', 'application/json')
        res.end(await response.text())
      })

      server.middlewares.use('/api/outfit', async (req, res) => {
        // Without GEMINI_API_KEY this answers 503 and the app falls back to its own picks.
        const chunks: Buffer[] = []
        for await (const chunk of req) chunks.push(chunk as Buffer)
        const request = new Request(new URL(req.originalUrl ?? req.url ?? '', 'http://localhost'), {
          method: req.method,
          headers: { 'Content-Type': 'application/json' },
          body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
        })
        const response = await handleOutfitRequest(request, gemini.key, gemini.model || undefined)
        res.statusCode = response.status
        res.setHeader('Content-Type', 'application/json')
        res.end(await response.text())
      })

      server.middlewares.use('/api/details', async (req, res) => {
        // Reads a care label with Gemini; without GEMINI_API_KEY it answers 503 and the fields stay empty.
        const chunks: Buffer[] = []
        for await (const chunk of req) chunks.push(chunk as Buffer)
        const request = new Request(new URL(req.originalUrl ?? req.url ?? '', 'http://localhost'), {
          method: req.method,
          headers: { 'Content-Type': 'application/json' },
          body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
        })
        const response = await handleDetailsRequest(request, gemini.key, gemini.model || undefined)
        res.statusCode = response.status
        res.setHeader('Content-Type', 'application/json')
        res.end(await response.text())
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Reads OPENWEATHER_API_KEY and GEMINI_API_KEY from .env.local (not exposed to the browser: no VITE_ prefix).
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      localApi(env.OPENWEATHER_API_KEY, { key: env.GEMINI_API_KEY, model: env.GEMINI_MODEL }),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'logo.svg'],
        manifest: {
          name: 'Ease',
          short_name: 'Ease',
          description: 'Dress for the weather with the clothes you already own.',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          background_color: '#F1F1F9',
          theme_color: '#F1F1F9',
          icons: [
            { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // Precache icons, illustrations and fonts so the app shell works offline.
          globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2}'],
          // Weather must be fresh; never serve it from the offline cache.
          navigateFallbackDenylist: [/^\/api\//],
        },
      }),
    ],
  }
})
