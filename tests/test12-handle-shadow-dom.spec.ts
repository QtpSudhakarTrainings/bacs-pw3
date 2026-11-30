import { test, expect } from '@playwright/test';

test('handle shadow DOM', async ({ page }) => {
    if(test.info().retry){
        test.skip();
        console.log(`Skipping retry for test: ${test.info().title}`);
    }
    
    await page.goto('https://vibetestq.com/testweb/sandbox/'); // replace with the URL containing shadow DOM

   await page.getByRole('link', { name: 'Drag, Drop & Shadow' }).click();
   await page.getByRole('textbox', { name: 'Type inside shadow DOM123...' }).fill('Hello Shadow DOM');

   // USe only playwright selectors or css to find shadow DOM elements
   // No extra techniques neede to work with shadow DOM elements like in selenium
   // Playwright by default identify the elements inside shadow DOM without any extra handling

});