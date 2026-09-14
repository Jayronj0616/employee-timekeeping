// One-time (or occasional) script to create/promote the platform Owner account.
// Usage: node --env-file=.env.local scripts/seed-owner.mjs <email> <password>
import { createClient } from '@supabase/supabase-js'

const [, , email, password] = process.argv

if (!email || !password) {
  console.error('Usage: node --env-file=.env.local scripts/seed-owner.mjs <email> <password>')
  process.exit(1)
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in the environment.')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function main() {
  const { data: existing } = await supabase.auth.admin.listUsers()
  const already = existing?.users?.find((u) => u.email?.toLowerCase() === email.toLowerCase())

  let userId
  if (already) {
    console.log(`User ${email} already exists in auth.users — updating password and role instead of creating a new one.`)
    const { data, error } = await supabase.auth.admin.updateUserById(already.id, { password })
    if (error) throw error
    userId = data.user.id
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    })
    if (error) throw error
    userId = data.user.id
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .upsert({ id: userId, role: 'owner', company_id: null, email, full_name: null }, { onConflict: 'id' })
  if (profileError) throw profileError

  console.log(`Owner account ready: ${email} (id: ${userId})`)
}

main().catch((err) => {
  console.error('Failed to seed owner account:', err.message ?? err)
  process.exit(1)
})
