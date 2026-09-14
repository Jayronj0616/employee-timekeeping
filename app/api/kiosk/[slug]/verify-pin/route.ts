import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyPin } from '@/lib/services/kiosk.service'

export async function POST(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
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

  const { pin } = await request.json()
  if (typeof pin !== 'string') {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const employee = await verifyPin(supabase, company.id, pin)
  if (!employee) {
    return NextResponse.json({ error: 'Invalid PIN' }, { status: 404 })
  }

  return NextResponse.json({ employee })
}
