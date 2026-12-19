import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  base: './',
  plugins: [
    viteSingleFile(),
    {
      name: 'third-party-credits',
      transformIndexHtml(html) {
        const credits = readFileSync('THIRD_PARTY_NOTICES.txt', 'utf8').replaceAll('--', '—')
        return html.replace('</body>', '<!-- ' + credits + ' -->\n</body>')
      },
    },
  ],
  build: { chunkSizeWarningLimit: 8000 },
})
