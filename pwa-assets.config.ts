import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// The logo is full-bleed (mint square, blue mark), so most icons use it as-is.
// Android's maskable icon gets mint padding so a circle crop never clips the mark.
const mint = '#d6ffb7'

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    transparent: { ...minimal2023Preset.transparent, padding: 0 },
    maskable: { ...minimal2023Preset.maskable, padding: 0.15, resizeOptions: { background: mint } },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: mint } },
  },
  images: ['public/logo.svg'],
})
