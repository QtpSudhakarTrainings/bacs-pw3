import { test, expect } from "@playwright/test"

test(`add employee `, { tag: '@smoke', }, async ({ page }) => {

    page.on("request",async (request)=>{
        console.log("Request URL: ", request.url());
        if (request.url().includes("/api/v2/pim/employees")){
            let res = await request.response();
            console.log(await res?.json())
        }
    });

    await page.goto("https://qtpsudhakar-stage-vibetestq-hrm.up.railway.app/web/index.php/auth/login")

    await page.getByRole('textbox', { name: 'Username' }).fill("testadmin");
    await page.getByPlaceholder("Password").fill("Vibetestq@123#");
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await page.getByRole('link', { name: 'PIM' }).click()

    await expect(page.getByRole('heading', { name: 'PIM' })).toBeVisible();
    await page.getByRole('link', { name: 'Add Employee' }).click();
    await page.getByRole('textbox', { name: 'First Name' }).fill("test");
    await page.getByRole('textbox', { name: 'Last Name' }).fill("user1")

    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('heading', { name: 'Personal Details' })).toBeVisible();
})
