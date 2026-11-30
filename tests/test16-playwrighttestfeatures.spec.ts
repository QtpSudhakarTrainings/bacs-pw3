import { test, expect } from "@playwright/test"

test.describe.configure({ mode: 'serial' });

test.describe("Login Test Scenario", { tag: '@smoke', }, () => {

    // before and after called hooks
    // these are optional and use only when you have pre and post conditions
    test.beforeAll(async ({ page }) => {
        console.log("Before all tests");
    });

    test.afterAll(async ({ page }) => {
        console.log("After all tests");
    });

    test.beforeEach(async ({ page }) => {
        console.log("Before each test");
    });

    test.afterEach(async ({ page }) => {
        console.log("After each test");
    });

    test('valid login test', async ({ page }) => {
        console.log("Executing valid login test");
    });

    test('invalid login test', async ({ page }) => {
        console.log("Executing invalid login test");
    });

});

