import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import OwnerNav from '@/components/OwnerNav'

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <OwnerNav />
        {children}
      </div>
    </div>
  )
}
