import { Given, Then, When } from '@wdio/cucumber-framework';
import { $, browser, expect } from '@wdio/globals';

// Rules for this file: e2e/playbooks/EDIT_PROFILE_FEATURE.md
// Reused steps live elsewhere: login (albums.steps.ts), Settings tab and restart (logout.steps.ts).

// Settings rows are built in this order: Profile, Privacy Policy, Logout.
const PROFILE_ROW = 'settings_cell_row_0';

const ids = {
    nameInput: 'profile_name_input',
    emailInput: 'profile_email_input',
    editButton: 'profile_edit_button',
    updateButton: 'profile_update_button',
};

async function nameValue(): Promise<string> {
    return (await $(`~${ids.nameInput}`).getAttribute('value')) ?? '';
}

// The name fills from UserDefaults first, then again from Supabase, which can
// overwrite anything typed in between. Wait for a value, then let the fetch land.
async function waitForProfileLoaded(): Promise<void> {
    await $(`~${ids.nameInput}`).waitForDisplayed({ timeout: 15000 });
    await browser.waitUntil(async () => (await nameValue()).length > 0, {
        timeout: 15000,
        timeoutMsg: 'Profile name never loaded',
    });
    await browser.pause(1500);
}

// Setup

Given('the user opens the Profile screen', async () => {
    await $('~settings_table_view').waitForDisplayed({ timeout: 10000 });
    await $(`~${PROFILE_ROW}`).click();
    await waitForProfileLoaded();
});

// Actions

When('the user taps the edit profile button', async () => {
    await $(`~${ids.editButton}`).click();
    await $(`~${ids.updateButton}`).waitForDisplayed({ timeout: 5000 });
});

// The trailing "\n" presses Return, which ends editing and closes the keyboard.
// Not dismissKeyboard(): its "~Done" fallback could hit the Edit/Done toggle.
When('the user changes the profile name to {string}', async (name: string) => {
    const field = $(`~${ids.nameInput}`);
    await field.clearValue();
    await field.addValue(`${name}\n`);
    await browser.waitUntil(async () => (await nameValue()) === name, {
        timeout: 5000,
        timeoutMsg: `Name field did not take "${name}"`,
    });
});

When('the user clears the profile name', async () => {
    await $(`~${ids.nameInput}`).clearValue();
});

When('the user taps the update profile button', async () => {
    await $(`~${ids.updateButton}`).click();
});

// Ok pops back to Settings.
When('the user confirms the profile update', async () => {
    await $('~Ok').click();
    await $('~settings_table_view').waitForDisplayed({ timeout: 10000 });
});

// Assertions

Then('the update profile button should be enabled', async () => {
    await expect($(`~${ids.updateButton}`)).toBeEnabled();
});

Then('the update profile button should be disabled', async () => {
    await expect($(`~${ids.updateButton}`)).toBeDisabled();
});

// The alert is a system alert, so its message is found by its label.
// The update goes to Supabase, so allow for the network.
Then('the profile update confirmation {string} is shown', async (message: string) => {
    await $(`~${message}`).waitForDisplayed({ timeout: 20000 });
});

Then('the profile name should be {string}', async (name: string) => {
    await browser.waitUntil(async () => (await nameValue()) === name, {
        timeout: 10000,
        timeoutMsg: `Expected profile name "${name}"`,
    });
});

Then('the profile email field should not be editable', async () => {
    await expect($(`~${ids.emailInput}`)).toBeDisplayed();
    await expect($(`~${ids.emailInput}`)).toBeDisabled();
});
