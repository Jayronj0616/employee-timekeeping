import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { findOrCreateEmployeeByName } from '@/lib/services/kiosk.service'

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

  const { name } = await request.json()
  if (typeof name !== 'string' || !name.trim()) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  try {
    const employee = await findOrCreateEmployeeByName(supabase, company.id, name)
    return NextResponse.json({ employee })
  } catch {
    return NextResponse.json({ error: 'Failed to look up employee' }, { status: 500 })
  }
}
