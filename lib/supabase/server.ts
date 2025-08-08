import { createClient } from "@supabase/supabase-js"

export const createServerClient = () => {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Missing Supabase environment variables for server client.")
  }
  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY, // Use service role key for server-side for full access
    {
      auth: {
        persistSession: false, // Sessions are not persisted on the server
      },
    },
  )
}
