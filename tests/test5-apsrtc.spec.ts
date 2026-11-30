import { test, expect } from "@playwright/test"

test("apsrtc test", async ({ page }) => {
    
    await page.goto("https://www.apsrtconline.in/eticket/");

    let fPlace = "HYDERABAD"
    let tPlace = "VIJAYAWADA"
    await page.getByRole('textbox', { name: 'From' }).describe("From location input").fill(fPlace);
    await page.locator(`//span[text()='${fPlace}']`).describe("Select from location from dropdown").click()

    await page.getByRole('textbox', { name: 'To' }).describe("To location input").fill(tPlace);
    await page.locator(`//span[text()='${tPlace}']`).describe("Select to location from dropdown").click()
    await page.getByRole('textbox', { name: 'Select date' }).describe("Select date input").click()
    await page.locator("//a[text()='30']").describe("Select date from calendar").click()
    await page.getByRole('button', { name: 'Search Buses' }).describe("Search Buses button").click()

    await page.locator("//span[text()='3582']/../..//button[text()='View Seats']").describe("View Seats button for bus 3582").click()

    await page.locator("ul.ssp-point-list li").first().describe("Select first boarding point").click()
    await page.waitForTimeout(1000);
    await page.locator("ul.ssp-point-list li").first().describe("Select first dropping point").click()
    await page.locator("button.sdm-seat.is-available").first().describe("Select first available seat").click()
    await page.getByRole('button', { name: 'Proceed' }).describe("Proceed button").click()
    await page.getByRole('textbox', { name: 'Phone number' }).describe("Phone number input").fill("9876543210")
    await page.getByRole('textbox', { name: 'Email id' }).describe("Email id input").fill("test@example.com")
    await page.getByRole('textbox', { name: 'Passenger 1 full name' }).describe("Passenger 1 full name input").fill("Test Passenger")
    await page.getByRole('textbox', { name: 'Passenger 1 age' }).describe("Passenger 1 age input").fill("30")
    await page.getByRole('button', { name: 'Male', exact: true }).describe("Select Male gender").click()
    await page.getByLabel('Passenger 1 concession type').describe("Select Passenger 1 concession type").selectOption({label:"GENERAL PUBLIC"})

    await page.getByRole('button', { name: 'Continue to Payment' }).describe("Continue to Payment button").click();

    await page.getByRole('checkbox', { name: 'I agree to APSRTC’s Terms and' }).uncheck()

    // css: button[class='sdm-seat is-available']
    // . refers class name: button.sdm-seat.is-available
    // xpath: //button[@class='sdm-seat is-available']

    // Durability
    // getbyrole
        // getbytext, getbylabel, getbyplaceholder
    
    // Dev has to assign
    // Instruct AI, it will add
    
});