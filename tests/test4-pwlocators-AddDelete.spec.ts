import { test, expect } from "@playwright/test"

test("add employee",async ({page})=>{

    await page.goto("https://qtpsudhakar-stage-vibetestq-hrm.up.railway.app/web/index.php/auth/login")

    // "" : double quotes
    //'' : single quotes
    //`` : template string

    await page.locator('//input[@name="username"]').fill("testadmin");
    await page.locator(`//input[@name='password']`).fill("Vibetestq@123#"); //template string
    await page.locator("//button[normalize-space()='Login']").click();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await page.getByRole('link', { name: 'PIM' }).click()

    await expect(page.getByRole('heading', { name: 'PIM' })).toBeVisible();
    await page.locator('a:has-text("Add Employee")').click();
    await page.locator('input[placeholder="First Name"]').fill("test");
    await page.locator('input[placeholder="Last Name"]').fill("user1")
    
    //read employee id
    let employeeId = await page.locator("//label[text()='Employee Id']/../..//input").inputValue();
    console.log(`Employee ID:  ${employeeId}`);

    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('heading', { name: 'Personal Details' })).toBeVisible();

    //delete employee
    await page.getByRole('link', { name: 'Employee List' }).click();
    await page.locator("//label[text()='Employee Id']/../..//input").fill(employeeId);
    await page.getByRole('button', { name: 'Search' }).click();

    await expect(page.getByText('(1) Record Found')).toBeVisible();
    await page.locator("i.bi-trash").click();
    await page.getByRole('button', { name: 'Yes, Delete' }).click();
    await expect(page.getByText('Successful')).toBeVisible({timeout: 20000});
    //https://playwright.dev/docs/test-timeouts
})
