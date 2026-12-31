"use client";

import { LogOutIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { GatewayApiError } from "@/core/api/errors";
import { fetch, getCsrfHeaders } from "@/core/api/fetcher";
import { useAuth } from "@/core/auth/AuthProvider";
import { logoutOtherSessions } from "@/core/auth/logout-others";
import { parseAuthError } from "@/core/auth/types";
import { useI18n } from "@/core/i18n/hooks";

import { SettingsSection } from "./settings-section";

export function AccountSettingsPage() {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const isSsoUser = Boolean(user?.oauth_provider);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionMessage, setSessionMessage] = useState("");
  const [sessionError, setSessionError] = useState("");
  const [sessionLoading, setSessionLoading] = useState(false);
  const [othersOpen, setOthersOpen] = useState(false);
  const [everywhereOpen, setEverywhereOpen] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (newPassword !== confirmPassword) {
      setError(t.settings.account.passwordMismatch);
      return;
    }
    if (newPassword.length < 8) {
      setError(t.settings.account.passwordTooShort);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getCsrfHeaders(),
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        const authError = parseAuthError(data);
        setError(authError.message);
        return;
      }

      setMessage(t.settings.account.passwordChangedSuccess);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setError(t.settings.account.networkError);
    } finally {
      setLoading(false);
    }
  };

  const handleLogoutOthers = async (keepCurrent: boolean) => {
    setSessionError("");
    setSessionMessage("");
    setSessionLoading(true);
    try {
      await logoutOtherSessions(keepCurrent);
      if (keepCurrent) {
        setOthersOpen(false);
        setSessionMessage(t.settings.account.signOutOthersSuccess);
        return;
      }
      setEverywhereOpen(false);
      await logout();
    } catch (err) {
      setSessionError(
        err instanceof GatewayApiError
          ? err.message
          : t.settings.account.networkError,
      );
    } finally {
      setSessionLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <SettingsSection title={t.settings.account.profileTitle}>
        <div className="space-y-2">
          <div className="grid grid-cols-[max-content_max-content] items-center gap-4">
            <span className="text-muted-foreground text-sm">
              {t.settings.account.email}
            </span>
            <span className="text-sm font-medium">{user?.email ?? "—"}</span>
            <span className="text-muted-foreground text-sm">
              {t.settings.account.role}
            </span>
            <span className="text-sm font-medium capitalize">
              {user?.system_role ?? "—"}
            </span>
            {isSsoUser && (
              <>
                <span className="text-muted-foreground text-sm">
                  {t.settings.account.ssoProvider}
                </span>
                <span className="text-sm font-medium capitalize">
                  {user?.oauth_provider}
                </span>
              </>
            )}
          </div>
        </div>
      </SettingsSection>

      {!isSsoUser ? (
        <SettingsSection
          title={t.settings.account.changePasswordTitle}
          description={t.settings.account.changePasswordDescription}
        >
          <form onSubmit={handleChangePassword} className="max-w-sm space-y-3">
            <Input
              type="password"
              placeholder={t.settings.account.currentPassword}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
            <Input
              type="password"
              placeholder={t.settings.account.newPassword}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
            />
            <Input
              type="password"
              placeholder={t.settings.account.confirmNewPassword}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
            {message && <p className="text-sm text-green-500">{message}</p>}
            <Button
              type="submit"
              variant="outline"
              size="sm"
              disabled={loading}
            >
              {loading
                ? t.settings.account.updating
                : t.settings.account.updatePassword}
            </Button>
          </form>
        </SettingsSection>
      ) : (
        <SettingsSection
          title={t.settings.account.changePasswordTitle}
          description={t.settings.account.ssoPasswordDescription}
        >
          <p className="text-muted-foreground text-sm">
            {t.settings.account.ssoPasswordMessage.replace(
              "{provider}",
              user?.oauth_provider ?? "",
            )}
          </p>
        </SettingsSection>
      )}

      <SettingsSection
        title={t.settings.account.sessionsTitle}
        description={t.settings.account.sessionsDescription}
      >
        <div className="space-y-3">
          {sessionError && (
            <p className="text-sm text-red-500">{sessionError}</p>
          )}
          {sessionMessage && (
            <p className="text-sm text-green-500">{sessionMessage}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={sessionLoading}
              onClick={() => setOthersOpen(true)}
            >
              {t.settings.account.signOutOthers}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={sessionLoading}
              onClick={() => setEverywhereOpen(true)}
            >
              {t.settings.account.signOutEverywhere}
            </Button>
          </div>
        </div>
      </SettingsSection>

      <Dialog open={othersOpen} onOpenChange={setOthersOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t.settings.account.signOutOthersConfirmTitle}
            </DialogTitle>
            <DialogDescription>
              {t.settings.account.signOutOthersConfirmDescription}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOthersOpen(false)}
              disabled={sessionLoading}
            >
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              disabled={sessionLoading}
              onClick={() => void handleLogoutOthers(true)}
            >
              {sessionLoading
                ? t.settings.account.updating
                : t.settings.account.signOutOthers}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={everywhereOpen} onOpenChange={setEverywhereOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t.settings.account.signOutEverywhereConfirmTitle}
            </DialogTitle>
            <DialogDescription>
              {t.settings.account.signOutEverywhereConfirmDescription}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEverywhereOpen(false)}
              disabled={sessionLoading}
            >
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={sessionLoading}
              onClick={() => void handleLogoutOthers(false)}
            >
              {sessionLoading
                ? t.settings.account.updating
                : t.settings.account.signOutEverywhere}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SettingsSection title="" description="">
        <Button
          variant="destructive"
          size="sm"
          onClick={logout}
          className="gap-2"
        >
          <LogOutIcon className="size-4" />
          {t.settings.account.signOut}
        </Button>
      </SettingsSection>
    </div>
  );
}
