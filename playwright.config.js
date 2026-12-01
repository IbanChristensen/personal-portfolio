import { defineConfig } from '@playwright/test';

const externalURL = process.env.PORTFOLIO_TEST_URL || undefined;
const port = 4177;
const baseURL = externalURL ?? `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests',
  reporter: 'list',
  fullyParallel: true,
  workers: 2,
  use: {
    baseURL,
    browserName: 'chromium',
    launchOptions: process.env.PLAYWRIGHT_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH }
      : {}
  },
  webServer: externalURL ? undefined : {
    command: `npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false
  }
});
