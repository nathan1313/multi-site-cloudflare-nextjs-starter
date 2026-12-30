import { afterEach, describe, expect, it } from "vitest";
import {
  getBrowserSupabase,
  getServerSupabase,
  isSupabaseConfigured,
  resetBrowserSupabase,
  type Database,
} from "../src/index.js";

const ORIGINAL_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ORIGINAL_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

afterEach(() => {
  resetBrowserSupabase();
  if (ORIGINAL_URL === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  else process.env.NEXT_PUBLIC_SUPABASE_URL = ORIGINAL_URL;

  if (ORIGINAL_KEY === undefined)
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = ORIGINAL_KEY;
});

describe("@starter/supabase clients", () => {
  it("reports configuration status and throws cleanly when env vars are missing", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    expect(isSupabaseConfigured()).toBe(false);
    expect(() => getBrowserSupabase()).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
    expect(() => getServerSupabase()).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });

  it("caches the browser singleton and creates fresh server clients per call", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo-tenant.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "demo-anon-key-placeholder";

    expect(isSupabaseConfigured()).toBe(true);

    const b1 = getBrowserSupabase();
    const b2 = getBrowserSupabase();
    expect(b1).toBe(b2);

    const s1 = getServerSupabase();
    const s2 = getServerSupabase();
    expect(s1).not.toBe(s2);
  });

  it("pins the typed Database GenericSchema shape", () => {
    const db: Database = {
      public: {
        Tables: {
          user_profiles: {
            Row: {
              id: "user-1",
              email: "alex@example.com",
              display_name: "Alex",
              subscription_tier: "pro",
              subscription_expires_at: null,
              stripe_customer_id: null,
              created_at: "2026-01-01T00:00:00Z",
              updated_at: "2026-01-01T00:00:00Z",
            },
            Insert: { id: "user-1", email: "alex@example.com" },
            Update: { display_name: "Alex R." },
            Relationships: [],
          },
          bookmarks: {
            Row: {
              id: "bm-1",
              user_id: "user-1",
              slug: "architecture-overview",
              kind: "guide",
              created_at: "2026-01-01T00:00:00Z",
            },
            Insert: {
              user_id: "user-1",
              slug: "architecture-overview",
              kind: "guide",
            },
            Update: {},
            Relationships: [],
          },
          stripe_events: {
            Row: {
              id: "evt_example",
              type: "checkout.session.completed",
              payload: {},
              processed_at: "2026-01-01T00:00:00Z",
            },
            Insert: {
              id: "evt_example",
              type: "checkout.session.completed",
              payload: {},
            },
            Update: {},
            Relationships: [],
          },
        },
        Views: {},
        Functions: {},
      },
    };
    expect(db.public.Tables.user_profiles.Row.email).toBe("alex@example.com");
    expect(db.public.Tables.bookmarks.Row.kind).toBe("guide");
    expect(db.public.Tables.stripe_events.Row.type).toBe(
      "checkout.session.completed",
    );
  });
});
