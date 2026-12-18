import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types.js";
import { ApiError } from "./http.js";

// Read the server's environment only when a route needs the database.
export function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new ApiError(500, "Database connection is not configured.");
  }

  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
