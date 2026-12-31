import { throwGatewayApiError } from "@/core/api/errors";
import { fetch } from "@/core/api/fetcher";

/**
 * Revoke other browser sessions by bumping ``token_version``.
 *
 * ``keepCurrent: true`` (the default) reissues this browser's cookies so
 * the caller stays signed in. ``keepCurrent: false`` also clears this
 * session — pair it with ``AuthProvider.logout`` to drop local state.
 * Personal access tokens are not revoked.
 */
export async function logoutOtherSessions(keepCurrent = true): Promise<void> {
  const response = await fetch("/api/v1/auth/logout-others", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ keep_current: keepCurrent }),
  });
  if (!response.ok) {
    await throwGatewayApiError(
      response,
      "Failed to sign out of other sessions",
    );
  }
}
