import { Given, When, Then } from '@cucumber/cucumber';
import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch({headless: false});
const context = await browser.newContext();
const page = await context.newPage();

Given('I navigate to login URL', async function () {
    await page.goto("https://qtpsudhakar-stage-vibetestq-hrm.up.railway.app/")
});

When('I enter username as {string}', async function (username) {
    await page.getByRole('textbox', { name: 'Username' }).fill(username);
});

When('I enter password as {string}', async function (password) {
    await page.getByRole('textbox', { name: 'Password' }).fill(password);
});

When('I click on login button', async function () {
    await page.getByRole('button', { name: 'Login' }).click();
});

Then('I will see dashboard', async function () {
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
}); 

When('I enter otp as {string}', async function (otp) {
  // Write code here that turns the phrase above into concrete actions
  return 'pending';
});