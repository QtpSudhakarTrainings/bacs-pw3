import { test, expect, Page } from "@playwright/test"

// test("description", async ({page})=>{ ... })
// Executing tests using Playwright test runner
// npx playwright test <testfile> to execute the test file
// npx refers local node modules
// if there is something installed in global we dont need to use npx
// vscode playwright extension
// - allows running and debugging tests directly from VSCode
// - inspect elements
// - record tests

test("login test", async ({ page }) => {// description, function

    // page is default fixture

    //navigate to hrm
    await page.goto("https://qtpsudhakar-stage-vibetestq-hrm.up.railway.app/web/index.php/auth/login")

    //enter user name
    await page.getByPlaceholder("Username").fill("testadmin")

    //enter password
    await page.getByPlaceholder("Password").fill("Vibetestq@123#")
    //click on login button
    await page.getByRole("button", { name: "Login" }).click()
    //verify login successful
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await page.getByRole('link', { name: 'PIM' }).click();
    await page.getByRole('button', { name: ' Add' }).click();
    await page.getByRole('textbox', { name: 'First Name' }).fill('test');
    
    await page.getByRole('textbox', { name: 'Last Name' }).fill('user');
    await page.getByRole('button', { name: 'Save' }).click();
    await page.getByText('test admin').click();
    await page.getByRole('menuitem', { name: 'Logout' }).click();

}) //description, a function

