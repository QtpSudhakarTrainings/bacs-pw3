import { Before, After, Status, setDefaultTimeout } from '@cucumber/cucumber';
import type { CustomWorld } from './world';

// Cucumber gives every step 5 seconds by default. The HRM server can take longer to wake up.
setDefaultTimeout(60_000);

// Runs before every scenario, so every scenario starts with its own fresh browser
Before(async function (this: CustomWorld) {
  await this.launch();
});

// Runs after every scenario, passed or failed: a screenshot on failure, then close the browser
After(async function (this: CustomWorld, { result }) {
  if (result?.status === Status.FAILED && this.page) {
    this.attach(await this.page.screenshot({ fullPage: true }), 'image/png');   // shows in the HTML report
  }
  await this.close();
});