/**
 * Shared baseline Database schema matching `@supabase/supabase-js`'s
 * `GenericSchema` shape (`{ Tables, Views, Functions }` under `public`).
 *
 * Each site runs against its OWN isolated Supabase project, so tables do
 * NOT carry a `site_id` or `site_origin` discriminator column — the
 * connection URL and JWT issuer enforce tenant isolation.
 */

export interface DatabaseRelationship {
  foreignKeyName: string;
  columns: string[];
  isOneToOne?: boolean;
  referencedRelation: string;
  referencedColumns: string[];
}

export interface UserProfileRow {
  id: string;
  email: string;
  display_name: string | null;
  subscription_tier: string | null;
  subscription_expires_at: string | null;
  stripe_customer_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookmarkRow {
  id: string;
  user_id: string;
  slug: string;
  kind: "blog" | "guide";
  created_at: string;
}

export interface StripeEventRow {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  processed_at: string;
}

export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: UserProfileRow;
        Insert: {
          id: string;
          email: string;
          display_name?: string | null;
          subscription_tier?: string | null;
          subscription_expires_at?: string | null;
          stripe_customer_id?: string | null;
        };
        Update: Partial<Omit<UserProfileRow, "id" | "created_at">>;
        Relationships: DatabaseRelationship[];
      };
      bookmarks: {
        Row: BookmarkRow;
        Insert: {
          id?: string;
          user_id: string;
          slug: string;
          kind: "blog" | "guide";
        };
        Update: Partial<Pick<BookmarkRow, "slug" | "kind">>;
        Relationships: DatabaseRelationship[];
      };
      stripe_events: {
        Row: StripeEventRow;
        Insert: {
          id: string;
          type: string;
          payload: Record<string, unknown>;
        };
        Update: Partial<Pick<StripeEventRow, "processed_at">>;
        Relationships: DatabaseRelationship[];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
}
