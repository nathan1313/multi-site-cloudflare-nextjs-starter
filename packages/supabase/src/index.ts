export {
  getBrowserSupabase,
  isSupabaseConfigured,
  resetBrowserSupabase,
  type BrowserSupabaseClient,
} from "./client.js";

export {
  getServerSupabase,
  type ServerSupabaseClient,
} from "./server.js";

export {
  getCurrentUser,
  requireSiteSession,
  SiteSessionError,
  type AuthClient,
  type CurrentSiteUser,
} from "./auth.js";

export type {
  BookmarkRow,
  Database,
  DatabaseRelationship,
  StripeEventRow,
  UserProfileRow,
} from "./types.js";
