import { test, expect } from '@playwright/test';

test('handle alerts', async ({ page }) => {

    await page.goto('https://www.apsrtconline.in/oprs-web/'); // replace with the URL that triggers the alert

    let fromLocation = 'HYDERABAD'; // replace with the desired from location
    let toLocation = 'VIJAYAWADA'; // replace with the desired to location

    page.on("dialog", async (dialog) => {
        console.log(dialog.message());
        await page.waitForTimeout(2000); // wait for 1 second before accepting the dialog
        await dialog.dismiss();
    });

    //close new website suggestion
    await page.getByRole('link', { name: 'Close' }).click();

    //click on search button before enter anything
    // It shows alert
    await page.getByRole("button", { name: "Check Availability" }).click();

    //enter from location
    await page.fill('#fromPlaceName', fromLocation); // replace with the appropriate selector and value
    await page.click("//span[text()='" + fromLocation + "']");

    await page.getByRole("button", { name: "Check Availability" }).click();

    await page.fill('#toPlaceName', toLocation); // replace with the appropriate selector and value
    await page.click(`//span[text()='${toLocation}']`);



});