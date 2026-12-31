import {
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
  rs,
} from "@rstest/core";

import { GatewayApiError } from "@/core/api/errors";
import { logoutOtherSessions } from "@/core/auth/logout-others";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

describe("logoutOtherSessions", () => {
  let originalFetch: typeof globalThis.fetch;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  test("POSTs keep_current true by default", async () => {
    const fetchSpy = rs.fn(async () => jsonResponse({ message: "ok" }));
    globalThis.fetch = fetchSpy as unknown as typeof globalThis.fetch;

    await logoutOtherSessions();

    const [url, init] = rs.mocked(fetchSpy).mock.calls[0] as unknown as [
      string,
      RequestInit & { body: string },
    ];
    expect(url).toBe("/api/v1/auth/logout-others");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ keep_current: true });
  });

  test("POSTs keep_current false when signing out everywhere", async () => {
    const fetchSpy = rs.fn(async () => jsonResponse({ message: "ok" }));
    globalThis.fetch = fetchSpy as unknown as typeof globalThis.fetch;

    await logoutOtherSessions(false);

    const [, init] = rs.mocked(fetchSpy).mock.calls[0] as unknown as [
      string,
      RequestInit & { body: string },
    ];
    expect(JSON.parse(init.body)).toEqual({ keep_current: false });
  });

  test("a 403 surfaces the gateway detail as GatewayApiError", async () => {
    globalThis.fetch = rs.fn(async () =>
      jsonResponse(
        {
          detail: "This endpoint requires interactive session authentication",
        },
        403,
      ),
    ) as unknown as typeof globalThis.fetch;

    const error = await logoutOtherSessions().catch((err: unknown) => err);

    expect(error).toBeInstanceOf(GatewayApiError);
    expect(error).toMatchObject({
      status: 403,
      message: "This endpoint requires interactive session authentication",
    });
  });
});
