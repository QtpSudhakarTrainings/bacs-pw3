import { test, expect } from "@playwright/test"

test("frame test", async ({ page }) => {

    await page.goto("https://api.jquery.com/hover/");
    const frame = page.frameLocator("(//div[@class='demo code-demo']//iframe)[2]"); //use frameLocator for iframe interactions
    await frame.getByText("Milk").hover();
    await page.waitForTimeout(1000); // Wait for any potential changes after hover
    await expect(frame.getByText("White")).toBeVisible();

    // await page.locator('#example-1-0 iframe').contentFrame().getByText('Carrots').click();
});