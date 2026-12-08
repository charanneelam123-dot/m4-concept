import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

/** Dev only: the scripts in scripts/films/ post finished films, music, photos and the engine sound here, written to public/media/. */
const saveFilms = (): Plugin => ({
  name: 'save-films',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__film', async (req, res) => {
      const name = new URL(req.url!, 'http://x').searchParams.get('name') || ''
      if (req.method !== 'POST' || !/^((intro|finale)-[a-z-]+\.(mp4|webp)|engine\.wav|(interior|collection|config)-[a-z0-9-]+\.webp|music-(intro|finale)\.mp3)$/.test(name)) { res.statusCode = 400; return res.end('bad') }
      const parts: Buffer[] = []
      for await (const c of req) parts.push(c as Buffer)
      await writeFile(resolve('public/media', name), Buffer.concat(parts))
      res.end('ok')
    })
  },
})

export default defineConfig({
  // GitHub Pages serves a project site from /<repo>/; the deploy workflow sets BASE_PATH
  base: process.env.BASE_PATH || '/',
  plugins: [react(), saveFilms()],
  build: {
    target: 'es2022',
    // three.js lives in the lazy stage chunk, loaded after the opening shot
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      // a styled page for addresses that do not exist; GitHub Pages serves 404.html for them
      input: { main: resolve('index.html'), notFound: resolve('404.html') },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/gsap')) return 'gsap'
        },
      },
    },
  },
})
