import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { Company, Profile } from '@/types'

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

async function uniqueSlug(base: string): Promise<string> {
  const supabase = createAdminClient()
  let slug = base || 'company'
  let suffix = 1

  while (true) {
    const { data } = await supabase.from('companies').select('id').eq('slug', slug).maybeSingle()
    if (!data) return slug
    suffix += 1
    slug = `${base}-${suffix}`
  }
}

/** Owner action: create a new client company + its admin Supabase Auth account. */
export async function createClientCompany(fields: {
  companyName: string
  adminEmail: string
  adminPassword: string
  adminFullName?: string
}): Promise<{ company: Company; profile: Profile }> {
  const supabase = createAdminClient()

  const slug = await uniqueSlug(slugify(fields.companyName))

  const { data: company, error: companyError } = await supabase
    .from('companies')
    .insert({ name: fields.companyName, slug })
    .select()
    .single()
  if (companyError) throw companyError

  const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
    email: fields.adminEmail,
    password: fields.adminPassword,
    email_confirm: true,
  })
  if (authError || !authUser.user) {
    // Roll back the company row so a failed signup doesn't leave an orphan tenant.
    await supabase.from('companies').delete().eq('id', company.id)
    throw authError ?? new Error('Failed to create admin account')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .insert({
      id: authUser.user.id,
      role: 'admin',
      company_id: company.id,
      email: fields.adminEmail,
      full_name: fields.adminFullName ?? null,
    })
    .select()
    .single()
  if (profileError) {
    await supabase.auth.admin.deleteUser(authUser.user.id)
    await supabase.from('companies').delete().eq('id', company.id)
    throw profileError
  }

  return { company: company as Company, profile: profile as Profile }
}

/** Owner action: list every client company with its admin profile. */
export async function listClients(): Promise<(Company & { admin: Profile | null })[]> {
  const supabase = createAdminClient()

  const { data: companies, error } = await supabase
    .from('companies')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error

  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'admin')
  if (profilesError) throw profilesError

  return (companies as Company[]).map((company) => ({
    ...company,
    admin: (profiles as Profile[]).find((p) => p.company_id === company.id) ?? null,
  }))
}

/** Owner action: suspend or reactivate a client company. */
export async function setCompanyActive(companyId: string, isActive: boolean): Promise<void> {
  const supabase = createAdminClient()
  const { error } = await supabase.from('companies').update({ is_active: isActive }).eq('id', companyId)
  if (error) throw error
}
