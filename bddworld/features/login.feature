Feature: Login functionality
Scenario: Login to the application

Given I navigate to login URL
When I enter username as "testadmin"
And I enter password as "Vibetestq@123#"
And I enter otp as "123456"
And I click on login button
Then I will see dashboard
