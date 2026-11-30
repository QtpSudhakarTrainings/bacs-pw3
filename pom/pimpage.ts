import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './basepage';

export class PimPage extends BasePage {
    private pim_header: Locator;
    private add_employee_link: Locator;
    constructor(page: Page) {
        super(page);
        this.pim_header = page.getByRole("heading", { name: "PIM" }).describe("PIM header");
        this.add_employee_link = page.getByRole("link", { name: "Add Employee" }).describe("Add Employee link");
    }

    async verifyPimHeaderText() {
        await expect(this.pim_header).toBeVisible();
        console.log(`Verified PIM header is visible`);
    }
    
    async clickAddEmployeeLink() {
        await this.add_employee_link.click();
        console.log(`Clicked on ${this.add_employee_link.description()}`);
    }
}