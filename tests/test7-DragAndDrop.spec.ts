import { test, expect } from "@playwright/test"

test("frame test", async ({ page }) => {

    await page.goto("https://jqueryui.com/droppable/");
    const frame = page.frameLocator("iframe.demo-frame"); //use frameLocator for iframe interactions
    
    const draggable = frame.locator("#draggable");
    const droppable = frame.locator("#droppable");
    
    await draggable.dragTo(droppable);
    await page.waitForTimeout(1000); // Wait for any potential changes after drag and drop

});