// One-off utility to delete a Supabase Auth user by email (e.g. cleaning up test accounts).
// Usage: node --env-file=.env.local scripts/delete-user.mjs <email>
import { createClient } from '@supabase/supabase-js'

const [, , email] = process.argv

if (!email) {
  console.error('Usage: node --env-file=.env.local scripts/delete-user.mjs <email>')
  process.exit(1)
}

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function main() {
  const { data, error } = await supabase.auth.admin.listUsers()
  if (error) throw error
  const user = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())
  if (!user) {
    console.log(`No user found with email ${email}`)
    return
  }
  const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id)
  if (deleteError) throw deleteError
  console.log(`Deleted user ${email} (id: ${user.id})`)
}

main().catch((err) => {
  console.error('Failed:', err.message ?? err)
  process.exit(1)
})
