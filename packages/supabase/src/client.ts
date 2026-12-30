import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types.js";

export type BrowserSupabaseClient = SupabaseClient<Database>;

let cached: BrowserSupabaseClient | null = null;

/**
 * Returns true when this site's build-time Supabase env vars are configured.
 * Handy for graceful degradation in local previews before provisioning a
 * Supabase project.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

/**
 * Returns the browser singleton for this site's isolated Supabase project.
 * Created lazily on first call and reused for the lifetime of the page.
 *
 * Throws if `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY`
 * is missing — configure them in the site's `.env.local` or Cloudflare
 * Pages environment variables.
 */
export function getBrowserSupabase(): BrowserSupabaseClient {
  if (cached) return cached;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "@starter/supabase: NEXT_PUBLIC_SUPABASE_URL and " +
        "NEXT_PUBLIC_SUPABASE_ANON_KEY must be set before " +
        "getBrowserSupabase() is called.",
    );
  }

  cached = createClient<Database>(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return cached;
}

/** Reset the cached browser client (intended for unit tests). */
export function resetBrowserSupabase(): void {
  cached = null;
}
