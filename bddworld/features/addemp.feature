Feature: Add Employee Scenarios
Scenario: Add Employee with all data

Given I navigate to login URL
When I enter username as "testadmin"
And I enter password as "Vibetestq@123#"
And I click on login button
Then I will see dashboard
When I click on PIM link
Then I see PIM Page
When I click on Add Employee link
Then I see Add Employee page
When I enter First Name as "test1" and Last Name as "user2"
And I click on Save Button
Then I see Personal Details Page
