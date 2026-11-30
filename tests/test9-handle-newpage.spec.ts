import { test, expect } from "@playwright/test"

test("handle new page", async ({ page }) => {
    
    //browser
    //  contexts
    //      pages

    await page.goto("https://qtpsudhakar-stage-vibetestq-hrm.up.railway.app/")

    // await page.waitForTimeout(1000);
    // let pages = page.context().pages();
    // let newPage = pages[pages.length-1];
    let newPagePromise = page.context().waitForEvent("page");
    await page.getByRole("link",{name:"Visit VibeTestQ for New Test Automation and GenAI training programs"}).click();
    let newPage = await newPagePromise;

    let anotherNewPagePromise = page.context().waitForEvent("page"); 
    await newPage.getByRole("link",{name:"Request a Trial "}).first().click();
    let anotherNewPage = await anotherNewPagePromise;

    await anotherNewPage.waitForLoadState();
    await anotherNewPage.locator("#name").fill("Test Name")
});