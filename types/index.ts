export type Role = 'owner' | 'admin'

export interface Company {
  id: string
  name: string
  slug: string
  is_active: boolean
  created_at: string
}

export interface Profile {
  id: string
  role: Role
  company_id: string | null
  email: string
  full_name: string | null
  created_at: string
}

export interface Employee {
  id: string
  company_id: string
  name: string
  pin: string
  daily_rate: number
  is_active: boolean
  is_deleted: boolean
  created_at: string
}

export interface TimeLog {
  id: string
  company_id: string
  employee_id: string
  date: string
  time_in: string | null
  time_out: string | null
  is_overtime: boolean
  overtime_hours: number
  is_deleted: boolean
  /** Object path in the private 'time-log-photos' Supabase Storage bucket, not a public URL. */
  photo_in_path: string | null
  photo_out_path: string | null
  lat_in: number | null
  lng_in: number | null
  lat_out: number | null
  lng_out: number | null
  created_at: string
  employee?: Employee
}

export type AttendanceStatus = 'on_time' | 'late' | 'absent'

export interface DailyAttendance {
  employee: Employee
  log: TimeLog | null
  status: AttendanceStatus
}

export interface Payroll {
  id: string
  company_id: string
  employee_id: string
  week_start: string
  week_end: string
  days_worked: number
  regular_hours: number
  overtime_hours: number
  daily_rate: number
  regular_pay: number
  overtime_pay: number
  total_salary: number
  created_at: string
  employee?: Employee
}
