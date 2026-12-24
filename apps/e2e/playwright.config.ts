import { defineConfig, devices } from '@playwright/test';
import { database, ports } from './src/support/stack.ts';

const url = (port: number) => `http://localhost:${port}`;

// The apps' `e2e` configuration is the production one without environment.production.ts: that file
// names the live API, and a test must only ever reach the API started here, through the /api proxy.
const webApp = (
  name: string,
  port: number,
  env: Record<string, string> = {},
) => ({
  name,
  command: `pnpm --filter ${name} start --configuration e2e --host 127.0.0.1 --port ${port}`,
  port,
  timeout: 180_000,
  env: { API_PROXY_TARGET: url(ports.api), ...env },
});

export default defineConfig({
  fullyParallel: true,
  reporter: 'list',
  use: { screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  // One project per app; its tests live in src/<app>/.
  projects: [
    { name: 'api', testDir: 'src/api', use: { baseURL: url(ports.api) } },
    {
      name: 'web-admin',
      testDir: 'src/web-admin',
      use: { ...devices['Desktop Chrome'], baseURL: url(ports.admin) },
    },
    {
      name: 'web-customer',
      testDir: 'src/web-customer',
      use: { ...devices['Desktop Chrome'], baseURL: url(ports.customer) },
    },
  ],
  webServer: [
    {
      name: 'api',
      command: 'node src/support/reset-database.ts && pnpm --filter api start',
      port: ports.api,
      timeout: 120_000,
      env: { ...database, PORT: String(ports.api) },
    },
    webApp('web-admin', ports.admin),
    // The server-side render fetches the translations from the app itself.
    webApp('web-customer', ports.customer, {
      SSR_SELF_ORIGIN: `http://127.0.0.1:${ports.customer}`,
    }),
  ],
});
