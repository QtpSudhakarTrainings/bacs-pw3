import { BasePage } from "./basepage";
import { Page, Locator, expect } from "@playwright/test";

export class PersonalDetailsPage extends BasePage {
    private personal_details_header: Locator;

    constructor(page: Page) {
        super(page);
        this.personal_details_header = page.getByRole("heading", { name: "Personal Details" }).describe("Personal Details header");
    }

    async verifyPersonalDetailsHeaderText() {
        await expect(this.personal_details_header).toBeVisible();
        console.log(`Verified Personal Details header is visible`);
    }
}