import { defineConfig } from '@playwright/test'

const port = 43178
export default defineConfig({
  testDir: './tests',
  timeout: 45000,
  fullyParallel: true,
  workers: 4,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    trace: 'retain-on-failure'
  },
  webServer: { command: 'node examples/serve.mjs', env: { PORT: String(port) }, port }
})
