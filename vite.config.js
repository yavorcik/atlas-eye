import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { execFileSync } from 'node:child_process'
import { env } from 'node:process'

const commit = env.COMMIT_REF || execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()

function nuclearRoutes(server) {
  server.middlewares.use((request, _response, next) => {
    if (['GET', 'HEAD'].includes(request.method) && request.url) {
      const [path, query] = request.url.split('?')
      if (/^\/(?:mission-control(?:\/(?:evidence|nuclear-readiness|transportation))?|part53-workspace|privacy)\/?$/.test(path)) {
        request.url = '/nuclear/index.html' + (query ? '?' + query : '')
      }
    }
    next()
  })
}

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  build: {
    rollupOptions: { input: { main: 'index.html', nuclear: 'nuclear/index.html', supplyChain: 'supply-chain/index.html' } },
  },
  plugins: [react(), {
    name: 'atlas-preview-identity',
    configureServer: nuclearRoutes,
    configurePreviewServer: nuclearRoutes,
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'build-info.json', source: JSON.stringify({ commit }) }) },
  }],
})
