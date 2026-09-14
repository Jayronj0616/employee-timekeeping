import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClientCompany, listClients } from '@/lib/services/company.service'

async function requireOwner() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.role !== 'owner') return null
  return user
}

export async function GET() {
  const owner = await requireOwner()
  if (!owner) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const clients = await listClients()
    return NextResponse.json({ clients })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to list clients' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  const owner = await requireOwner()
  if (!owner) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { companyName, adminEmail, adminPassword, adminFullName } = body ?? {}

  if (!companyName || !adminEmail || !adminPassword) {
    return NextResponse.json(
      { error: 'companyName, adminEmail, and adminPassword are required' },
      { status: 400 }
    )
  }

  try {
    const { company, profile } = await createClientCompany({
      companyName,
      adminEmail,
      adminPassword,
      adminFullName,
    })
    return NextResponse.json({ company, profile }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create client' },
      { status: 400 }
    )
  }
}
