import { defineConfig } from '@playwright/test';

const port = 4173;
const viewports = {
  'desktop-1080': { width: 1920, height: 1080 },
  'desktop-720': { width: 1280, height: 720 },
  mobile: { width: 390, height: 844 },
};

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: `http://localhost:${port}` },
  projects: Object.entries(viewports).map(([name, viewport]) => ({
    name,
    use: { browserName: 'chromium', viewport, hasTouch: name === 'mobile' },
  })),
  webServer: {
    command: 'npm run build && npm run preview',
    port,
    reuseExistingServer: false,
  },
});
