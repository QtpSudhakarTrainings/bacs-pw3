import { IWorldOptions, setWorldConstructor, World } from '@cucumber/cucumber';
import { Browser, Page, BrowserContext, chromium } from '@playwright/test';

export class CustomWorld extends World {
    browser!: Browser;
    page!: Page;
    context!: BrowserContext;

    constructor(options: IWorldOptions) {
        super(options);
    }

    async launch() {
        this.browser = await chromium.launch({ headless: false});
        this.context = await this.browser.newContext();   // so steps can goto('/web/...')
        this.page = await this.context.newPage();
    }

    async close() {
        await this.browser.close();
    }
}
setWorldConstructor(CustomWorld);