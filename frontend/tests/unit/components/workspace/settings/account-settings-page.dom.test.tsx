import { afterEach, beforeEach, expect, test, rs } from "@rstest/core";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";

import { AccountSettingsPage } from "@/components/workspace/settings/account-settings-page";
import { useAuth } from "@/core/auth/AuthProvider";
import { logoutOtherSessions } from "@/core/auth/logout-others";
import { enUS } from "@/core/i18n/locales/en-US";

rs.mock("@/core/auth/AuthProvider", () => ({ useAuth: rs.fn() }));
rs.mock("@/core/i18n/hooks", () => ({ useI18n: () => ({ t: enUS }) }));
rs.mock("@/core/auth/logout-others", () => ({
  logoutOtherSessions: rs.fn(),
}));
rs.mock("@/core/api/fetcher", () => ({
  fetch: rs.fn(),
  getCsrfHeaders: () => ({}),
}));

const localUser = {
  id: "u-1",
  email: "user@example.com",
  system_role: "user" as const,
  needs_setup: false,
  oauth_provider: null,
};

const ssoUser = {
  ...localUser,
  oauth_provider: "google",
};

const logout = rs.fn(async () => undefined);

function authFor(
  user: typeof localUser | typeof ssoUser,
): ReturnType<typeof useAuth> {
  return {
    user,
    isAuthenticated: true,
    isLoading: false,
    logout,
    refreshUser: rs.fn(),
    applyUser: rs.fn(),
  } as unknown as ReturnType<typeof useAuth>;
}

beforeEach(() => {
  rs.mocked(useAuth).mockReturnValue(authFor(localUser));
  rs.mocked(logoutOtherSessions).mockResolvedValue(undefined);
  logout.mockClear();
});
afterEach(() => {
  cleanup();
  rs.clearAllMocks();
});

function mount() {
  render(<AccountSettingsPage />);
}

test("shows session revocation for password and SSO accounts", () => {
  mount();
  expect(
    screen.getByRole("button", { name: enUS.settings.account.signOutOthers }),
  ).toBeTruthy();
  expect(
    screen.getByRole("button", {
      name: enUS.settings.account.signOutEverywhere,
    }),
  ).toBeTruthy();

  cleanup();
  rs.mocked(useAuth).mockReturnValue(authFor(ssoUser));
  mount();
  expect(
    screen.getByRole("button", { name: enUS.settings.account.signOutOthers }),
  ).toBeTruthy();
});

test("sign out of other sessions requires confirmation before calling the API", async () => {
  mount();
  fireEvent.click(
    screen.getByRole("button", { name: enUS.settings.account.signOutOthers }),
  );
  expect(logoutOtherSessions).not.toHaveBeenCalled();

  const dialog = await screen.findByRole("dialog");
  expect(
    within(dialog).getByText(enUS.settings.account.signOutOthersConfirmTitle),
  ).toBeTruthy();

  fireEvent.click(
    within(dialog).getByRole("button", { name: enUS.common.cancel }),
  );
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(logoutOtherSessions).not.toHaveBeenCalled();

  fireEvent.click(
    screen.getByRole("button", { name: enUS.settings.account.signOutOthers }),
  );
  const confirmDialog = await screen.findByRole("dialog");
  fireEvent.click(
    within(confirmDialog).getByRole("button", {
      name: enUS.settings.account.signOutOthers,
    }),
  );

  await waitFor(() => expect(logoutOtherSessions).toHaveBeenCalledWith(true));
  expect(logout).not.toHaveBeenCalled();
  await screen.findByText(enUS.settings.account.signOutOthersSuccess);
});

test("sign out everywhere confirms, revokes other sessions, then logs out", async () => {
  mount();
  fireEvent.click(
    screen.getByRole("button", {
      name: enUS.settings.account.signOutEverywhere,
    }),
  );
  expect(logoutOtherSessions).not.toHaveBeenCalled();

  const dialog = await screen.findByRole("dialog");
  fireEvent.click(
    within(dialog).getByRole("button", {
      name: enUS.settings.account.signOutEverywhere,
    }),
  );

  await waitFor(() => expect(logoutOtherSessions).toHaveBeenCalledWith(false));
  await waitFor(() => expect(logout).toHaveBeenCalledTimes(1));
});
