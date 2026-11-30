import { test } from '../fixtures/basetest';

test("base example test", async ({ testCreds, basePage, loginPage }) => {

    await basePage.navigate("https://qtpsudhakar-stage-vibetestq-hrm.up.railway.app/web/index.php/auth/login")

    await loginPage.verifyLoginHeaderText()
    await loginPage.enterUsername(testCreds.userName);
    await loginPage.enterPassword(testCreds.password);
    await loginPage.clickLogin();

})