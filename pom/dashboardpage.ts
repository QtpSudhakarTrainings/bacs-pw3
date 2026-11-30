import { BasePage } from './basepage';
import { Locator, Page, expect } from '@playwright/test';

export class DashboardPage extends BasePage {

    private dashboard_header: Locator;
    private pim_link: Locator;
    
    constructor(page: Page) {
        super(page);
        this.dashboard_header = page.getByRole("heading", { name: "Dashboard" }).describe("Dashboard header");
        this.pim_link = page.getByRole("link", { name: "PIM" }).describe("PIM link");
    }

    async verifyDashboardHeaderText() {
        await expect(this.dashboard_header).toBeVisible();
        console.log(`Verified dashboard header is visible`);
    }

    async clickPimLink() {
        await this.pim_link.click();
        console.log(`Clicked on ${this.pim_link.description()}`);
    }

}