import { test, expect } from '@playwright/test';

test('handle file input', async ({ page }) => {

    await page.goto('https://qtpsudhakar-stage-vibetestq-hrm.up.railway.app/');
    await page.locator('//input[@name="username"]').fill("testadmin");
    await page.locator(`//input[@name='password']`).fill("Vibetestq@123#"); //template string
    await page.locator("//button[normalize-space()='Login']").click();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

    await page.getByRole("link",{name:"My Info"}).click();
    await page.getByRole("button",{name:"Add"}).click();

    // await page.setInputFiles('input[type="file"]', 'path/to/your/file.txt'); // replace with the actual file path
    let fileChooserPromise = page.waitForEvent("filechooser");
    await page.locator("//div[text()='Browse']").click();
    let fileChooser = await fileChooserPromise;
    await fileChooser.setFiles('files/demo.txt'); // replace with the actual file path

    await page.locator("//h6[text()='Add Attachment']/..//button[normalize-space()='Save']").click();

    // let downloadPromise =  page.waitForEvent("download");
    // //perform actions to trigger the download
    // let download = await downloadPromise;
    // await download.saveAs('downloads/demo.txt'); // replace with the desired download path

});