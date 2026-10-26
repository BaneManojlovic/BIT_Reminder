# Edit Profile Feature Testing Playbook

## 🧭 Where the Feature Lives
- **Entry point:** Settings tab (`tab_settings`), then the first row, `settings_cell_row_0` (rows are 0 Profile, 1 Privacy Policy, 2 Logout).
- **Screen:** `ProfileView.swift`, a SwiftUI view inside a `UIHostingController` that `SettingsViewController` pushes.
- **Logic:** `ProfileViewModel.swift`
  - `getInitialProfile()` loads the `profiles` row using `.single()`. A missing row makes it fail with a 406.
  - `updateProfileButtonTapped()` uploads the avatar (if one is set), updates the `profiles` row, and caches the user in UserDefaults.
- **Title:** reads "Profile" in view mode and "Edit Profile" in edit mode.

### What can be edited
| Field | Editable | Rule |
|---|---|---|
| Name | Yes, in edit mode only | Must match `^([A-Z][a-z]*\s)+[A-Z][a-z]*$`: two or more words, each starting with an uppercase letter, letters only (no digits). |
| Email | **Never** (always `.disabled(true)`) | Shown for reference only. |
| Avatar | Yes, in edit mode, through the SwiftUI `PhotosPicker` | Any image. |

### When "Update Profile" is enabled
The button only exists in edit mode. It is **disabled** in any of these cases:
- the name or email is empty
- nothing changed (the name and email match their starting values and no new image was picked)
- the name fails validation (`isFormNotValid`)

---

## 📸 UI Architecture & Accessibility Identifiers
> All identifiers below are set in `ProfileView.swift`. The text fields get theirs through the `accessibilityIdPrefix` parameter of `BaseCustomTextFieldView`. Tests: `e2e/features/profile.feature` and `e2e/step-definitions/profile.steps.ts`.

### 1. Screen
- **Screen container (ScrollView):** `profile_screen_container`
- **Back button (toolbar, `arrow.left` icon, no label):** `profile_back_button`
- **Edit / Done toggle (toolbar):** `profile_edit_button`. Its label switches between "Edit" and "Done".

### 2. Avatar
- **Avatar image:** `profile_avatar_image`
- **Photo picker button (edit mode only):** `profile_avatar_picker_button`

### 3. Form (via `accessibilityIdPrefix`)
- **Name field:** `profile_name_input`
- **Name error label:** `profile_name_error`
- **Email field (read-only):** `profile_email_input`

### 4. Actions
- **Change Password button (NavigationLink):** `profile_change_password_button`
- **Delete account button:** `profile_delete_account_button`
- **Update Profile button (edit mode only):** `profile_update_button`

### 5. System alerts (no custom IDs; match by label)
| Alert | Title | Message | Buttons |
|---|---|---|---|
| Update success | "Profile updated" | "Your profile was successfully updated." | `~Ok` (goes back to Settings) |
| Update failure | "Error" | "Error updating profile: …" | `~Ok` (stays on Profile) |
| Delete confirmation | "Are you sure you want to delete user account?" | (empty) | `~Delete` / `~Cancel` |

---

## 🏃‍♂️ Automation Behavior Rules
1. **Use a freshly registered user, never the static account.**
   - Editing changes server data, and deleting the account is permanent. Start each scenario with `registerFreshUser()` from `e2e/support/registration.ts`, as the Albums steps do.
   - Fresh users start with the name "Test User" and have a `profiles` row, so `getInitialProfile()` won't fail with a 406.
2. **Wait for the profile to load before editing.**
   - The fields first fill from UserDefaults, then again from Supabase. Wait until `profile_name_input` holds a non-empty value before tapping Edit.
3. **Names must not contain digits.**
   - `<timestamp>` cannot be used to make names unique; the regex rejects digits.
   - Use fixed letter-only values such as "Edited User" or "Jane Doe".
4. **Do not use the `~Done` keyboard fallback on this screen.**
   - The toolbar Edit/Done toggle is also labelled "Done", so `dismissKeyboard()`'s `~Done` tap could leave edit mode instead of closing the keyboard.
   - Find the toggle by `~profile_edit_button`, and close the keyboard with `browser.hideKeyboard()` only.
5. **Check name errors through the button, not the error text.**
   - `BaseCustomTextFieldView` sets the name error message only when the name is *valid*, so the label for an invalid name is empty.
   - Assert that `profile_update_button` is disabled, or that `profile_name_error` exists, but do not compare its text until the app bug is fixed.
6. **One update per visit.**
   - `profileUpdateSuccess` is never reset, so the success alert only fires once per screen instance.
   - After an update, tap `~Ok`, which returns to Settings. Reopen Profile through `settings_cell_row_0` before checking or editing again.
7. **Prove the save worked by reopening the screen.**
   - After the success alert, reopen Profile and assert that `profile_name_input` shows the new name.
   - For a stronger check, run `terminateApp` + `activateApp` first, so the value comes from Supabase rather than the in-memory view.
8. **The avatar picker is out of process.**
   - SwiftUI's `PhotosPicker` runs in a system process, the same as the Albums picker.
   - Select a photo with the native predicate `type == "XCUIElementTypeImage" AND label BEGINSWITH "Photo, "` and a `mobile: tap` at the element center (see `albums.steps.ts`).
   - The picker closes on its own after a selection, with no "Choose" button.
9. **Delete account is destructive.**
   - Run it only with a fresh user, and tag it `@destructive`.
   - The delete removes the `profiles` row but not the Supabase auth user. After about 3 seconds the app goes to Splash, and from there to Login.

---

## 📋 Standard Gherkin Sentences Allowed
**Reuse these existing steps (do not redefine them, or Cucumber will report duplicate step definitions):**
- `Given the user is logged into the application` (`albums.steps.ts`): registers a fresh user and lands on Home
- `And the user navigates to the Settings tab` (`logout.steps.ts`)
- `When the app is restarted` (`logout.steps.ts`)
- `Then the "[id]" element is displayed` (`common.steps.ts`)

**New steps for `profile.steps.ts`:**
- `And the user opens the Profile screen`
- `When the user taps the edit profile button`
- `And the user changes the profile name to "[name]"`
- `And the user taps the update profile button`
- `Then the update profile button should be disabled`
- `Then the update profile button should be enabled`
- `Then the profile update confirmation "Your profile was successfully updated." is shown`
- `When the user confirms the profile update`
- `Then the profile name should be "[name]"`
- `Then the profile email field should not be editable`

### Suggested scenarios
1. **Happy path:** change the name to "Edited User", tap Update, confirm the alert, reopen Profile, and check the name is "Edited User".
2. **No changes:** enter edit mode without changing anything; Update is disabled.
3. **Invalid name:** enter "edited user" (lowercase); Update is disabled.
4. **Empty name:** clear the name; Update is disabled.
5. **Email locked:** in edit mode, the email field can't be edited.
6. **Persistence:** after a successful update, restart the app, reopen Profile, and the new name is still shown.
7. *(Optional, `@destructive`)* **Delete account:** tap Delete, confirm, and the Login screen appears.
