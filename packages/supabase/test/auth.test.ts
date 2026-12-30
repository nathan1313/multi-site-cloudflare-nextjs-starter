import { describe, expect, it, vi } from "vitest";
import {
  getCurrentUser,
  requireSiteSession,
  SiteSessionError,
  type AuthClient,
  type UserProfileRow,
} from "../src/index.js";

interface StubOptions {
  authUser: { id: string; email: string } | null;
  profileRows: UserProfileRow[];
  profileError?: { message: string };
}

function createAuthStub(opts: StubOptions) {
  const calls: Array<{
    filters: Array<{ column: string; value: unknown }>;
    limit?: number;
  }> = [];

  const eqFilters: Array<{ column: string; value: unknown }> = [];
  let limit: number | undefined;

  const builder: Record<string, unknown> = {
    select: () => builder,
    eq: (column: string, value: unknown) => {
      eqFilters.push({ column, value });
      return builder;
    },
    limit: (n: number) => {
      limit = n;
      return builder;
    },
    then: (
      onfulfilled?: (value: { data: unknown; error: unknown }) => unknown,
      onrejected?: (reason: unknown) => unknown,
    ) => {
      calls.push({ filters: eqFilters.slice(), limit });
      const payload = opts.profileError
        ? { data: null, error: opts.profileError }
        : { data: opts.profileRows, error: null };
      return Promise.resolve(payload).then(onfulfilled, onrejected);
    },
  };

  const client = {
    auth: {
      async getUser() {
        return { data: { user: opts.authUser }, error: null };
      },
    },
    from(_table: string) {
      eqFilters.length = 0;
      limit = undefined;
      return builder;
    },
  } as unknown as AuthClient;

  return { client, calls };
}

const makeProfile = (
  overrides: Partial<UserProfileRow> = {},
): UserProfileRow => ({
  id: "user-1",
  email: "reader@example.com",
  display_name: "Casey",
  subscription_tier: "free",
  subscription_expires_at: null,
  stripe_customer_id: null,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  ...overrides,
});

describe("getCurrentUser", () => {
  it("returns null when unauthenticated", async () => {
    const { client } = createAuthStub({ authUser: null, profileRows: [] });
    expect(await getCurrentUser(client)).toBeNull();
  });

  it("returns { user, profile } when session and profile exist", async () => {
    const { client, calls } = createAuthStub({
      authUser: { id: "user-9", email: "reader@example.com" },
      profileRows: [
        makeProfile({
          id: "user-9",
          display_name: "Jordan",
          subscription_tier: "pro",
        }),
      ],
    });
    const current = await getCurrentUser(client);
    expect(current?.user.id).toBe("user-9");
    expect(current?.profile.displayName).toBe("Jordan");
    expect(current?.profile.subscriptionTier).toBe("pro");
    expect(calls[0]?.filters).toEqual([{ column: "id", value: "user-9" }]);
    expect(calls[0]?.limit).toBe(1);
  });

  it("returns null when the profile query errors", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { client } = createAuthStub({
        authUser: { id: "user-1", email: "reader@example.com" },
        profileRows: [],
        profileError: { message: "permission denied" },
      });
      expect(await getCurrentUser(client)).toBeNull();
      expect(errSpy).toHaveBeenCalledOnce();
    } finally {
      errSpy.mockRestore();
    }
  });
});

describe("requireSiteSession", () => {
  it("throws SiteSessionError(401) when unauthenticated or profile missing", async () => {
    const anon = createAuthStub({ authUser: null, profileRows: [] });
    await expect(requireSiteSession(anon.client)).rejects.toBeInstanceOf(
      SiteSessionError,
    );

    const noProfile = createAuthStub({
      authUser: { id: "user-1", email: "reader@example.com" },
      profileRows: [],
    });
    await expect(requireSiteSession(noProfile.client)).rejects.toMatchObject({
      name: "SiteSessionError",
      statusCode: 401,
    });
  });

  it("returns the current site user on success", async () => {
    const { client } = createAuthStub({
      authUser: { id: "user-1", email: "reader@example.com" },
      profileRows: [makeProfile()],
    });
    const current = await requireSiteSession(client);
    expect(current.profile.email).toBe("reader@example.com");
  });
});
