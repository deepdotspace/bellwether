import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { appIdDefine } from 'deepspace/build'

const appDir = fileURLToPath(new URL('.', import.meta.url))

// Standalone config for pure unit tests (scoring math). Deliberately does NOT
// load the app's vite.config.ts Cloudflare plugin, which isn't vitest-compatible.
export default defineConfig({
  define: appIdDefine({ appDir }),
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
})
