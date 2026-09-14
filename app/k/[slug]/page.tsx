import { createAdminClient } from '@/lib/supabase/admin'
import KioskClient from './KioskClient'

export default async function KioskPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = createAdminClient()

  const { data: company } = await supabase
    .from('companies')
    .select('id, name, is_active')
    .eq('slug', slug)
    .maybeSingle()

  if (!company || !company.is_active) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white p-4">
        <div className="text-center">
          <h1 className="text-xl font-bold mb-2">This kiosk is not available</h1>
          <p className="text-gray-400">Check the link and try again, or contact your administrator.</p>
        </div>
      </div>
    )
  }

  return <KioskClient companyName={company.name} slug={slug} />
}
