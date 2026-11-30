import { test, expect } from "@playwright/test"
import testData from "../testdata/test2-pwlocators.json";

testData.addemployee.forEach(employee => {

    test(`add employee ${employee.firstName} ${employee.lastName}`, { tag: '@smoke', }, async ({ page }) => {

        await page.goto("https://qtpsudhakar-stage-vibetestq-hrm.up.railway.app/web/index.php/auth/login")

        await page.getByRole('textbox', { name: 'Username' }).fill("testadmin");
        await page.getByPlaceholder("Password").fill("Vibetestq@123#");
        await page.getByRole('button', { name: 'Login' }).click();
        // Hard assertions fails the test on failure and tests stops execution immediately
        await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
        await page.getByRole('link', { name: 'PIM' }).click()

        // Soft assertion, test will continue even if this fails
        // the final result will be failed if any soft assertion fails
        await expect.soft(page.getByRole('heading', { name: 'PIM' })).toBeVisible();
        await page.getByRole('link', { name: 'Add Employee' }).click();
        // await Promise.all([
        //     page.getByRole('textbox', { name: 'First Name' }).fill(employee.firstName),
        //     page.getByRole('textbox', { name: 'Last Name' }).fill(employee.lastName)
        // ]);
        await page.getByRole('textbox', { name: 'First Name' }).fill(employee.firstName);
        await page.getByRole('textbox', { name: 'Last Name' }).fill(employee.lastName);

        await page.getByRole('button', { name: 'Save' }).click();
        await expect(page.getByRole('heading', { name: 'Personal Details' })).toBeVisible();
    })

});
