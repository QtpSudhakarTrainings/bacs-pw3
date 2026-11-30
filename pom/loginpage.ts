import { Locator, Page,expect } from '@playwright/test';
import { BasePage } from './basepage';
export class LoginPage extends BasePage {

    private username_textbox: Locator;
    private password_textbox: Locator;
    private login_button: Locator;
    private login_header: Locator;

    constructor(page:Page) {
        super(page);
        this.username_textbox = page.getByPlaceholder("Username").describe("Username textbox");
        this.password_textbox = page.getByPlaceholder("Password").describe("Password textbox");
        this.login_button = page.getByRole("button", { name: "Login" }).describe("Login button");
        this.login_header = page.getByRole("heading", { name: "Login" }).describe("Login header");
    }

    async enterUsername(username: string) {
        await this.username_textbox.fill(username);
        console.log(`Entered username: ${username} on ${this.username_textbox.description()}`);
    }

    async enterPassword(password: string) {
        await this.password_textbox.fill(password);
        console.log(`Entered password: ${password} on ${this.password_textbox.description()}`);
    }

    async clickLogin() {
        await this.login_button.click();
        console.log(`Clicked on ${this.login_button.description()}`);
    }

    async verifyLoginHeaderText() {
        await expect(this.login_header).toBeVisible();
        console.log(`Verified login header is visible`);
    }

}