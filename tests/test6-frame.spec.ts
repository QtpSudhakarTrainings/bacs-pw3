import { test, expect } from "@playwright/test"

test("frame test", async ({ page }) => {

    await page.goto("https://api.jquery.com/dblclick/");
    await page.locator("div.code-demo").scrollIntoViewIfNeeded()
    const frame = page.frameLocator("div.code-demo iframe"); //use frameLocator for iframe interactions
    
    await frame.locator("div").dblclick();
    await page.waitForTimeout(1000); // Wait for any potential changes after double click
    await frame.locator("div").dblclick();

});