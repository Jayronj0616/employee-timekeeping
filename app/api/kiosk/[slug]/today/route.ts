import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getTodayLog } from '@/lib/services/kiosk.service'

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = createAdminClient()

  const { data: company } = await supabase
    .from('companies')
    .select('id, is_active')
    .eq('slug', slug)
    .maybeSingle()

  if (!company || !company.is_active) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const employeeId = request.nextUrl.searchParams.get('employeeId')
  if (!employeeId) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const log = await getTodayLog(supabase, company.id, employeeId)
  return NextResponse.json({ log })
}
