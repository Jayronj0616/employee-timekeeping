import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getTodayLog, recordTimeOut } from '@/lib/services/kiosk.service'

const STORAGE_BUCKET = 'time-log-photos'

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

  const formData = await request.formData()
  const employeeId = formData.get('employeeId')
  const photo = formData.get('photo')
  const lat = formData.get('lat')
  const lng = formData.get('lng')

  if (typeof employeeId !== 'string' || !(photo instanceof Blob)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  // Look up today's open log server-side rather than trusting a client-supplied
  // log id, so a kiosk client can never close out an arbitrary log.
  const todayLog = await getTodayLog(supabase, company.id, employeeId)
  if (!todayLog || !todayLog.time_in || todayLog.time_out) {
    return NextResponse.json({ error: 'No open time-in found for today' }, { status: 400 })
  }

  const path = `${company.id}/${employeeId}_out_${Date.now()}.jpg`
  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, photo, { contentType: 'image/jpeg', upsert: false })

  if (uploadError) {
    return NextResponse.json({ error: 'Failed to upload photo' }, { status: 500 })
  }

  const location =
    typeof lat === 'string' && typeof lng === 'string'
      ? { lat: Number(lat), lng: Number(lng) }
      : undefined

  try {
    const log = await recordTimeOut(supabase, todayLog.id, path, location)
    return NextResponse.json({ log })
  } catch {
    return NextResponse.json({ error: 'Failed to record time out' }, { status: 500 })
  }
}
