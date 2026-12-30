import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database, UserProfileRow } from "./types.js";

/**
 * Minimal Supabase client surface required by auth helpers.
 * Both `getBrowserSupabase()` and `getServerSupabase()` satisfy this type,
 * and unit tests can pass lightweight stubs.
 */
export type AuthClient = SupabaseClient<Database>;

export interface CurrentSiteUser {
  user: User;
  profile: {
    id: string;
    email: string;
    displayName: string | null;
    subscriptionTier: string | null;
  };
}

/**
 * Thrown by `requireSiteSession` when no valid Supabase auth session or
 * matching `user_profiles` row exists for this site's Supabase project.
 */
export class SiteSessionError extends Error {
  readonly statusCode: 401;

  constructor(message: string) {
    super(message);
    this.name = "SiteSessionError";
    this.statusCode = 401;
  }
}

/**
 * Looks up the authenticated user and matching `user_profiles` row in this
 * site's Supabase project. Returns `null` for anonymous visitors or missing
 * profiles without throwing.
 */
export async function getCurrentUser(
  client: AuthClient,
): Promise<CurrentSiteUser | null> {
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError || !userData.user) {
    return null;
  }
  const user = userData.user;

  const { data: profileRows, error: profileError } = await client
    .from("user_profiles")
    .select("*")
    .eq("id", user.id)
    .limit(1);

  if (profileError) {
    console.error(
      `@starter/supabase: user_profiles query failed for user ${user.id}: ${profileError.message}`,
    );
    return null;
  }

  const profiles: UserProfileRow[] = (profileRows ?? []) as UserProfileRow[];
  const row = profiles[0];
  if (!row) {
    return null;
  }

  return {
    user,
    profile: {
      id: row.id,
      email: row.email,
      displayName: row.display_name ?? null,
      subscriptionTier: row.subscription_tier ?? null,
    },
  };
}

/**
 * Throwing variant of `getCurrentUser`. Raises `SiteSessionError(401)` when
 * no authenticated site session is present.
 */
export async function requireSiteSession(
  client: AuthClient,
): Promise<CurrentSiteUser> {
  const current = await getCurrentUser(client);
  if (!current) {
    throw new SiteSessionError(
      "@starter/supabase: no active auth session for this site",
    );
  }
  return current;
}
