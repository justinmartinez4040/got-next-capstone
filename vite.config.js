import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Optional hero background: drop public/hero.mp4 (or public/hero.jpg) in and
// restart the dev server. Without either file the hero uses its CSS
// film-grain gradient. Checked at startup so the app never requests a file
// that isn't there.
const has = (file) => existsSync(fileURLToPath(new URL(`./public/${file}`, import.meta.url)))
const heroMedia = has('hero.mp4') ? 'video' : has('hero.jpg') ? 'image' : 'none'

export default defineConfig({
  plugins: [react()],
  define: {
    __HERO_MEDIA__: JSON.stringify(heroMedia),
  },
})
