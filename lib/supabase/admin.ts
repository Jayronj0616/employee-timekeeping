import 'server-only'
import { createClient } from '@supabase/supabase-js'

/**
 * Service-role client — bypasses RLS entirely. Only ever import this from an
 * `app/api/**` route handler (owner client-creation, kiosk actions). Never
 * import it from a page, layout, or client component.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}
