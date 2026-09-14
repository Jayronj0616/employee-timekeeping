import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Employee, TimeLog } from '@/types'
import { getPhilippineDateParts, OVERTIME_START } from '@/lib/services/timekeeping.service'

/**
 * Kiosk operations, called only from `app/api/kiosk/[slug]/**` route handlers
 * with a service-role client (employees never authenticate, so RLS can't
 * scope them — the route resolves `slug -> companyId` and every function
 * here takes that companyId explicitly instead of relying on a session).
 */

export async function verifyPin(supabase: SupabaseClient, companyId: string, pin: string): Promise<Employee | null> {
  const { data, error } = await supabase
    .from('employees')
    .select('*')
    .eq('company_id', companyId)
    .eq('is_active', true)
    .eq('is_deleted', false)
    .eq('pin', pin)
    .maybeSingle()

  if (error || !data) return null
  return data as Employee
}

async function getNextDefaultPin(supabase: SupabaseClient, companyId: string): Promise<string> {
  const { data, error } = await supabase
    .from('employees')
    .select('pin')
    .eq('company_id', companyId)
    .like('pin', '0%')

  if (error || !data) return '0001'

  const defaultPins = data
    .map((e) => e.pin)
    .filter((p: string) => /^0\d{3}$/.test(p))
    .map((p: string) => parseInt(p, 10))

  if (defaultPins.length === 0) return '0001'

  const max = Math.max(...defaultPins)
  return String(max + 1).padStart(4, '0')
}

export async function findOrCreateEmployeeByName(
  supabase: SupabaseClient,
  companyId: string,
  name: string
): Promise<Employee> {
  const trimmedName = name.trim()

  const { data, error } = await supabase
    .from('employees')
    .select('*')
    .eq('company_id', companyId)
    .ilike('name', trimmedName)
    .eq('is_active', true)
    .eq('is_deleted', false)
    .maybeSingle()

  if (error) throw new Error('Failed to look up employee')
  if (data) return data as Employee

  const defaultPin = await getNextDefaultPin(supabase, companyId)

  const { data: newEmployee, error: insertError } = await supabase
    .from('employees')
    .insert({
      company_id: companyId,
      name: trimmedName,
      pin: defaultPin,
      is_active: true,
    })
    .select()
    .single()

  if (insertError) throw new Error('Failed to create employee')
  return newEmployee as Employee
}

export async function getTodayLog(supabase: SupabaseClient, companyId: string, employeeId: string): Promise<TimeLog | null> {
  const { dateStr } = getPhilippineDateParts(new Date())

  const { data, error } = await supabase
    .from('time_logs')
    .select('*')
    .eq('company_id', companyId)
    .eq('employee_id', employeeId)
    .eq('date', dateStr)
    .eq('is_deleted', false)
    .maybeSingle()

  if (error) return null
  return data as TimeLog | null
}

export async function recordTimeIn(
  supabase: SupabaseClient,
  companyId: string,
  employeeId: string,
  photoPath: string,
  location?: { lat: number; lng: number }
): Promise<TimeLog> {
  const { dateStr } = getPhilippineDateParts(new Date())

  const { data, error } = await supabase
    .from('time_logs')
    .insert({
      company_id: companyId,
      employee_id: employeeId,
      date: dateStr,
      time_in: new Date().toISOString(),
      photo_in_path: photoPath,
      lat_in: location?.lat ?? null,
      lng_in: location?.lng ?? null,
    })
    .select()
    .single()

  if (error) throw error
  return data as TimeLog
}

export async function recordTimeOut(
  supabase: SupabaseClient,
  logId: string,
  photoPath: string,
  location?: { lat: number; lng: number }
): Promise<TimeLog> {
  const now = new Date()
  const { minutesFromMidnight } = getPhilippineDateParts(now)

  let isOvertime = false
  let overtimeHours = 0

  if (minutesFromMidnight > OVERTIME_START) {
    overtimeHours = Number(((minutesFromMidnight - OVERTIME_START) / 60).toFixed(2))
    isOvertime = true
  }

  const { data, error } = await supabase
    .from('time_logs')
    .update({
      time_out: now.toISOString(),
      photo_out_path: photoPath,
      is_overtime: isOvertime,
      overtime_hours: overtimeHours,
      lat_out: location?.lat ?? null,
      lng_out: location?.lng ?? null,
    })
    .eq('id', logId)
    .select()
    .single()

  if (error) throw error
  return data as TimeLog
}
