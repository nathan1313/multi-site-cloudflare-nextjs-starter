import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types.js";

export type ServerSupabaseClient = SupabaseClient<Database>;

/**
 * Returns a fresh, stateless Supabase client bound to the site's env vars.
 *
 * Intended for build-time queries (`generateStaticParams`, `generateMetadata`,
 * `sitemap.ts`) and stateless edge handlers. Deliberately NOT a singleton so
 * module-level state never leaks across static page builds or requests.
 */
export function getServerSupabase(): ServerSupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "@starter/supabase: NEXT_PUBLIC_SUPABASE_URL and " +
        "NEXT_PUBLIC_SUPABASE_ANON_KEY must be set before " +
        "getServerSupabase() is called.",
    );
  }

  return createClient<Database>(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
