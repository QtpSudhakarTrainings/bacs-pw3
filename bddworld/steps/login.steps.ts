import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { CustomWorld } from '../support/world';

Given('I navigate to login URL', async function (this:CustomWorld) {
    await this.page.goto("https://qtpsudhakar-stage-vibetestq-hrm.up.railway.app/")
});

When('I enter username as {string}', async function (this:CustomWorld,username) {
    await this.page.getByRole('textbox', { name: 'Username' }).fill(username);
});

When('I enter password as {string}', async function (this:CustomWorld,password) {
    await this.page.getByRole('textbox', { name: 'Password' }).fill(password);
});

When('I click on login button', async function (this:CustomWorld) {
    await this.page.getByRole('button', { name: 'Login' }).click();
});

Then('I will see dashboard', async function (this:CustomWorld) {
    await expect(this.page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
}); 

When('I enter otp as {string}', async function (otp) {
  // Write code here that turns the phrase above into concrete actions
  return 'pending';
});