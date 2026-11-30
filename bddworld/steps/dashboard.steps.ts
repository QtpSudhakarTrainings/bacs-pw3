import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { CustomWorld } from '../support/world';

When('I click on PIM link', async function (this:CustomWorld) {
    await this.page.getByRole('link', { name: 'PIM' }).click();
});

Then('I see PIM Page', async function (this:CustomWorld) {
    await expect(this.page).toHaveURL(/.*pim/);
});

When('I click on Add Employee link', async function (this:CustomWorld) {
    await this.page.getByRole('link', { name: 'Add Employee' }).click();
});

Then('I see Add Employee page', async function (this:CustomWorld) {
    await expect(this.page).toHaveURL(/.*addEmployee/);
});
When('I enter First Name as {string} and Last Name as {string}', async function (this:CustomWorld, firstName, lastName) {
    await this.page.getByRole('textbox', { name: 'First Name' }).fill(firstName);
    await this.page.getByRole('textbox', { name: 'Last Name' }).fill(lastName);
});

When('I click on Save Button', async function (this:CustomWorld) {
    await this.page.getByRole('button', { name: 'Save' }).click();
});

Then('I see Personal Details Page', async function (this:CustomWorld) {
    await expect(this.page).toHaveURL(/.*viewPersonalDetails/);
});