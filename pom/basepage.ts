import { Page } from '@playwright/test';

export class BasePage {
    
    // private: can be used to define private members for the class
    // protected: can be used to define members accessible in derived classes
    // public: can be used to define members accessible from anywhere
    protected page: Page;
    constructor(page: Page) {
        this.page = page;
    }

    async navigate(url: string){
        await this.page.goto(url);
        console.log(`Navigated to ${url}`);
    }

    async getTitle() {
        const title = await this.page.title();
        console.log(`Page title is: ${title}`);
        return title;
    }
}
