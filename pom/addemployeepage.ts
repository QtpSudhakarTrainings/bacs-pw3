import { BasePage } from "./basepage";
import { Page, Locator, expect } from "@playwright/test";

export class AddEmployeePage extends BasePage {

    private add_employee_header: Locator;
    private firstname_textbox: Locator;
    private lastname_textbox: Locator;
    private save_button: Locator;

    constructor(page: Page) {
        super(page);
        this.add_employee_header = page.getByRole("heading", { name: "Add Employee" }).describe("Add Employee header");
        this.firstname_textbox = page.getByPlaceholder("First Name").describe("First Name textbox");
        this.lastname_textbox = page.getByPlaceholder("Last Name").describe("Last Name textbox");
        this.save_button = page.getByRole("button", { name: "Save" }).describe("Save button");
    }

    async verifyAddEmployeeHeaderText() {
        await expect(this.add_employee_header).toBeVisible();
        console.log(`Verified Add Employee header is visible`);
    }

    async enterFirstName(firstname: string) {
        await this.firstname_textbox.fill(firstname);
        console.log(`Entered first name: ${firstname}`);
    }

    async enterLastName(lastname: string) {
        await this.lastname_textbox.fill(lastname);
        console.log(`Entered last name: ${lastname}`);
    }

    async clickSaveButton() {
        await this.save_button.click();
        console.log(`Clicked on ${this.save_button.description()}`);
    }
}