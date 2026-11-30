import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { CustomWorld } from '../support/world';

// ─── Login Page Locators ───────────────────────────────────────────────────
const loginHeading  = (w: CustomWorld) => w.page.getByRole('heading', { name: 'Login' }).describe('Login page heading');
const usernameInput = (w: CustomWorld) => w.page.getByRole('textbox', { name: 'Username' }).describe('Username input field');
const passwordInput = (w: CustomWorld) => w.page.getByRole('textbox', { name: 'Password' }).describe('Password input field');
const loginButton   = (w: CustomWorld) => w.page.getByRole('button', { name: 'Login' }).describe('Login submit button');

Given('I navigate to login URL', async function (this:CustomWorld) {
    await this.page.goto("https://qtpsudhakar-stage-vibetestq-hrm.up.railway.app/")
});

When('I enter username as {string}', async function (this:CustomWorld,username) {
    await usernameInput(this).fill(username);
});

When('I enter password as {string}', async function (this:CustomWorld,password) {
    await passwordInput(this).fill(password);
});

When('I click on login button', async function (this:CustomWorld) {
    await loginButton(this).click();
});

Then('I will see dashboard', async function (this:CustomWorld) {
    await expect(this.page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
}); 

When('I enter otp as {string}', async function (this: CustomWorld, otp) {
  // Write code here that turns the phrase above into concrete actions
  return 'pending';
});