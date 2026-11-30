import { test as base, expect as baseExpect} from "@playwright/test"
import { BasePage } from "../pom/basepage";
import { LoginPage } from "../pom/loginpage";
import { DashboardPage } from "../pom/dashboardpage";

type Creds ={
    userName:string,
    password:string
}

let testCreds = {
    userName: "testadmin",
    password: "Vibetestq@123#"
}

type App={
    basePage: BasePage,
    loginPage: LoginPage
    DashboardPage: DashboardPage,
}
// Base test controls hooks
// Base passes fixtures to test

// hooks
// worker, test

//data, pom...etc

//export const test = base.extend<{variables:types}>({ define type for custom fixtures });
export const test = base.extend<{testCreds:Creds, basePage:BasePage, loginPage:LoginPage}>({
    testCreds:async ({ }, use) => {
        await use(testCreds);
    },
    basePage:async({page},use)=>{
        await use(new BasePage(page));
    },
    loginPage:async({page},use)=>{
        await use(new LoginPage(page));
    }
});

export const expect = baseExpect;