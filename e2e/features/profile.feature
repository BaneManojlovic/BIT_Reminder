Feature: Edit Profile
  As a signed-in user
  I want to edit my profile name
  So that my account shows the right details

  Background:
    Given the user is logged into the application
    And the user navigates to the Settings tab
    And the user opens the Profile screen

  Scenario: Updating the name saves it to the profile
    When the user taps the edit profile button
    And the user changes the profile name to "Edited User"
    Then the update profile button should be enabled
    When the user taps the update profile button
    Then the profile update confirmation "Your profile was successfully updated." is shown
    When the user confirms the profile update
    And the user opens the Profile screen
    Then the profile name should be "Edited User"

  Scenario: Update is disabled when nothing has changed
    When the user taps the edit profile button
    Then the update profile button should be disabled

  Scenario Outline: Update is disabled for an invalid name "<name>"
    When the user taps the edit profile button
    And the user changes the profile name to "<name>"
    Then the update profile button should be disabled

    Examples:
      | name        |
      | edited user |
      | Edited      |

  Scenario: Update is disabled when the name is empty
    When the user taps the edit profile button
    And the user clears the profile name
    Then the update profile button should be disabled

  Scenario: Email cannot be edited
    When the user taps the edit profile button
    Then the profile email field should not be editable

  Scenario: Updated name is kept after restarting the app
    When the user taps the edit profile button
    And the user changes the profile name to "Restarted User"
    And the user taps the update profile button
    And the user confirms the profile update
    And the app is restarted
    And the user navigates to the Settings tab
    And the user opens the Profile screen
    Then the profile name should be "Restarted User"
