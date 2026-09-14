import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AdminNav from '@/components/AdminNav'
import { AdminCompanyProvider } from '@/lib/admin-context'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('company_id, companies(name)')
    .eq('id', user.id)
    .maybeSingle()

  // proxy.ts already gates role/company, but be defensive if this layout
  // is ever reached without a valid admin profile.
  if (!profile?.company_id) redirect('/login')

  const companyName = (profile.companies as unknown as { name: string } | null)?.name ?? 'Company'

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <AdminNav companyName={companyName} />
        <AdminCompanyProvider value={{ companyId: profile.company_id, companyName }}>
          {children}
        </AdminCompanyProvider>
      </div>
    </div>
  )
}
