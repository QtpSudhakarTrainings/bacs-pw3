import { test } from '@playwright/test';
import { LoginPage } from '../pom/loginpage';
import { PimPage } from '../pom/pimpage';
import { AddEmployeePage } from '../pom/addemployeepage';
import { PersonalDetailsPage } from '../pom/personaldetailspage';
import { BasePage } from '../pom/basepage';
import { DashboardPage } from '../pom/dashboardpage';

test('basic pom add employee test', async ({ page}) => {

    let basePage = new BasePage(page);
    await basePage.navigate("https://qtpsudhakar-stage-vibetestq-hrm.up.railway.app/web/index.php/auth/login")

    let loginPage = new LoginPage(page);
    await loginPage.verifyLoginHeaderText()
    await loginPage.enterUsername("testadmin");
    await loginPage.enterPassword("Vibetestq@123#");
    await loginPage.clickLogin();

    let dashboardPage = new DashboardPage(page);
    await dashboardPage.verifyDashboardHeaderText();
    await dashboardPage.clickPimLink();

    let pimPage = new PimPage(page);
    await pimPage.verifyPimHeaderText();
    await pimPage.clickAddEmployeeLink();

    let addEmployeePage = new AddEmployeePage(page);
    await addEmployeePage.verifyAddEmployeeHeaderText();
    await addEmployeePage.enterFirstName("John");
    await addEmployeePage.enterLastName("Doe");
    await addEmployeePage.clickSaveButton();

    let personalDetailsPage = new PersonalDetailsPage(page);
    await personalDetailsPage.verifyPersonalDetailsHeaderText();

});