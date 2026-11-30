import { defineConfig, devices } from '@playwright/test';

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  globalTimeout: 600000, // Maximum time testsuite can run for (in milliseconds)
  timeout: 300000, // Default test timeout. If test takes more time it will fail
  expect: { // Maximum time to wait for expect conditions
    timeout: 15000,
  },
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 1,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['./reporters/dashboard-reporter.ts', {
      outputFile: 'dashboard-report/index.html',
      title: 'BACS Playwright Dashboard',
      live: true,                // open the report during a run; it refreshes itself
      bundle: !!process.env.CI,  // on CI: copy traces/videos into the report and zip it
      // owners: { 'tests/test13*': 'team-pom' },   // or tag tests '@owner:x' / '@area:x'
      // areas:  { 'tests/*locators*': 'locators' },
      notify: {
        when: 'failure',         // 'always' | 'failure' | 'never'
        // Webhooks/SMTP come from env vars so secrets stay out of the repo:
        // DASHBOARD_SLACK_WEBHOOK, DASHBOARD_TEAMS_WEBHOOK, DASHBOARD_WEBHOOK,
        // DASHBOARD_EMAIL_TO, DASHBOARD_EMAIL_FROM, DASHBOARD_SMTP_URL (email needs: npm i -D nodemailer)
      },
    }],
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    // baseURL: 'https://qtpsudhakar-stage-vibetestq-hrm.up.railway.app',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    screenshot: 'on-first-failure',
    
    actionTimeout:10000, // Any action failed, it will maximum wait for this timeout
    navigationTimeout: 10000, // Maximum time to wait for page navigation
    headless: !!process.env.CI, // Headed locally for visibility; headless on CI (GitHub runners have no display)
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },

    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  // Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:5002',
  //   reuseExistingServer: !process.env.CI,
  //   timeout: 60000 // Maximum time to wait for the dev server to start
  // },
});
