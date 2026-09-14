import { createClient } from '@/lib/supabase/client'
import { TimeLog, AttendanceStatus, Payroll } from '@/types'

const LATE_CUTOFF_MINUTES = 8 * 60 + 10  // 8:10 AM
const WORK_START_MINUTES = 8 * 60         // 8:00 AM
const OVERTIME_START_MINUTES = 18 * 60    // 6:00 PM
const LUNCH_START_MINUTES = 12 * 60       // 12:00 PM
const LUNCH_END_MINUTES = 13 * 60         // 1:00 PM

// ── Pure PH-timezone / hours math — the single source of truth. ────────────
// Import these rather than reimplementing hour or date logic elsewhere.

export function toPhMinutes(iso: string): number {
  const phString = new Date(iso).toLocaleString('en-US', { timeZone: 'Asia/Manila' })
  const d = new Date(phString)
  return d.getHours() * 60 + d.getMinutes()
}

export function calcHours(log: TimeLog | null): { regular: number; ot: number } {
  if (!log?.time_in || !log?.time_out) return { regular: 0, ot: 0 }

  const inMinutes = toPhMinutes(log.time_in)
  const outMinutes = toPhMinutes(log.time_out)
  const effectiveStart = Math.max(inMinutes, WORK_START_MINUTES)

  if (outMinutes <= effectiveStart) return { regular: 0, ot: 0 }

  // Lunch deduction: only if worked through the 12–1 window
  const workedThroughLunch = inMinutes < LUNCH_END_MINUTES && outMinutes > LUNCH_START_MINUTES
  const lunchDeduction = workedThroughLunch ? 60 : 0

  // OT calculation (past 6PM)
  let regular = 0
  let ot = 0

  const effectiveOtStart = Math.max(effectiveStart, OVERTIME_START_MINUTES)

  if (outMinutes > OVERTIME_START_MINUTES) {
    regular = (OVERTIME_START_MINUTES - effectiveStart) - lunchDeduction
    ot = outMinutes - effectiveOtStart
  } else {
    regular = (outMinutes - effectiveStart) - lunchDeduction
  }

  return {
    regular: Math.max(0, Number((regular / 60).toFixed(2))),
    ot: Math.max(0, Number((ot / 60).toFixed(2))),
  }
}

export function getPhilippineDateParts(date: Date) {
  const phString = date.toLocaleString('en-US', { timeZone: 'Asia/Manila' })
  const phDate = new Date(phString)
  return {
    dateStr: `${phDate.getFullYear()}-${String(phDate.getMonth() + 1).padStart(2, '0')}-${String(phDate.getDate()).padStart(2, '0')}`,
    minutesFromMidnight: phDate.getHours() * 60 + phDate.getMinutes(),
  }
}

export function getAttendanceStatus(timeIn: string | null): AttendanceStatus {
  if (!timeIn) return 'absent'
  const { minutesFromMidnight } = getPhilippineDateParts(new Date(timeIn))
  return minutesFromMidnight > LATE_CUTOFF_MINUTES ? 'late' : 'on_time'
}

/** Returns Sunday–Saturday date strings for the week containing `date` */
export function getPayrollWeekDates(date: Date): { weekStart: string; weekEnd: string; dates: string[] } {
  const phString = date.toLocaleString('en-US', { timeZone: 'Asia/Manila' })
  const phDate = new Date(phString)
  const day = phDate.getDay() // 0 = Sunday

  const sunday = new Date(phDate)
  sunday.setDate(phDate.getDate() - day)

  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday)
    d.setDate(sunday.getDate() + i)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })

  return { weekStart: dates[0], weekEnd: dates[6], dates }
}

export const OVERTIME_START = OVERTIME_START_MINUTES
export const WORK_START = WORK_START_MINUTES

// ── Admin-side operations ───────────────────────────────────────────────────
// Run in Client Components via the browser Supabase client. RLS scopes every
// read/write to the signed-in admin's own company_id automatically; inserts
// still need company_id passed explicitly to satisfy the RLS `with check`.

export async function createEmployee(
  companyId: string,
  fields: { name: string; pin: string; daily_rate: number }
): Promise<import('@/types').Employee> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('employees')
    .insert({ ...fields, company_id: companyId, is_active: true })
    .select()
    .single()
  if (error) throw error
  return data as import('@/types').Employee
}

export async function softDeleteEmployee(employeeId: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('employees')
    .update({ is_deleted: true })
    .eq('id', employeeId)
  if (error) throw error
}

export async function softDeleteLog(logId: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('time_logs')
    .update({ is_deleted: true })
    .eq('id', logId)
  if (error) throw error
}

export async function softDeleteLogsByDate(companyId: string, dateStr: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('time_logs')
    .update({ is_deleted: true })
    .eq('company_id', companyId)
    .eq('date', dateStr)
    .eq('is_deleted', false)
  if (error) throw error
}

export async function updateLogTimes(
  logId: string,
  timeIn: string,
  timeOut: string | null
): Promise<TimeLog> {
  const supabase = createClient()
  const now = new Date()
  const { dateStr } = getPhilippineDateParts(now)

  function toISO(timeStr: string) {
    return new Date(`${dateStr}T${timeStr}:00+08:00`).toISOString()
  }

  let isOvertime = false
  let overtimeHours = 0

  if (timeOut) {
    const [h, m] = timeOut.split(':').map(Number)
    const outMinutes = h * 60 + m
    if (outMinutes > OVERTIME_START_MINUTES) {
      overtimeHours = Number(((outMinutes - OVERTIME_START_MINUTES) / 60).toFixed(2))
      isOvertime = true
    }
  }

  const { data, error } = await supabase
    .from('time_logs')
    .update({
      time_in: toISO(timeIn),
      time_out: timeOut ? toISO(timeOut) : null,
      is_overtime: isOvertime,
      overtime_hours: overtimeHours,
    })
    .eq('id', logId)
    .select()
    .single()

  if (error) throw error
  return data as TimeLog
}

// ── Payroll ───────────────────────────────────────────────────────────────

export async function getPayrollWeekLogs(companyId: string, weekStart: string, weekEnd: string): Promise<TimeLog[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('time_logs')
    .select('*')
    .eq('company_id', companyId)
    .gte('date', weekStart)
    .lte('date', weekEnd)
    .eq('is_deleted', false)

  if (error) throw error
  return data as TimeLog[]
}

export async function savePayroll(records: Omit<Payroll, 'id' | 'created_at' | 'employee'>[]): Promise<void> {
  const supabase = createClient()
  for (const record of records) {
    const { error } = await supabase
      .from('payrolls')
      .upsert(record, { onConflict: 'employee_id,week_start' })
    if (error) throw error
  }
}

export async function getPayrollByWeek(companyId: string, weekStart: string): Promise<(Payroll & { employee: import('@/types').Employee })[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('payrolls')
    .select('*, employee:employees(*)')
    .eq('company_id', companyId)
    .eq('week_start', weekStart)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data as (Payroll & { employee: import('@/types').Employee })[]
}

export async function getPayrollWeekList(companyId: string): Promise<string[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('payrolls')
    .select('week_start')
    .eq('company_id', companyId)
    .order('week_start', { ascending: false })

  if (error) throw error
  const unique = [...new Set((data as { week_start: string }[]).map(r => r.week_start))]
  return unique
}
