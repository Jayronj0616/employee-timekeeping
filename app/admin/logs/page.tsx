'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAdminCompany } from '@/lib/admin-context'
import { calcHours } from '@/lib/services/timekeeping.service'
import { Employee, TimeLog } from '@/types'

interface LogRow extends TimeLog {
  employee: Employee
}

function formatDateTime(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function LogsPage() {
  const supabase = useMemo(() => createClient(), [])
  const { companyId } = useAdminCompany()

  const [logs, setLogs] = useState<LogRow[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [employeeFilter, setEmployeeFilter] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({})

  async function loadEmployees() {
    const { data } = await supabase
      .from('employees')
      .select('*')
      .eq('company_id', companyId)
      .order('name')
    if (data) setEmployees(data as Employee[])
  }

  async function resolvePhotoUrls(rows: LogRow[]) {
    const paths = Array.from(
      new Set(rows.flatMap((l) => [l.photo_in_path, l.photo_out_path]).filter((p): p is string => !!p))
    )
    if (paths.length === 0) return

    const { data } = await supabase.storage.from('time-log-photos').createSignedUrls(paths, 3600)
    if (!data) return

    setPhotoUrls((prev) => {
      const next = { ...prev }
      data.forEach((item) => {
        if (item.signedUrl && item.path) next[item.path] = item.signedUrl
      })
      return next
    })
  }

  async function loadLogs() {
    setLoading(true)
    let query = supabase
      .from('time_logs')
      .select('*, employee:employees(*)')
      .eq('company_id', companyId)
      .order('date', { ascending: false })
      .eq('is_deleted', false)

    if (employeeFilter) query = query.eq('employee_id', employeeFilter)
    if (startDate) query = query.gte('date', startDate)
    if (endDate) query = query.lte('date', endDate)

    const { data, error } = await query
    if (!error && data) {
      setLogs(data as unknown as LogRow[])
      resolvePhotoUrls(data as unknown as LogRow[])
    }
    setLoading(false)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadEmployees()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadLogs()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeFilter, startDate, endDate])

  function exportCSV() {
    const header = 'Employee Name,Date,Time In,Time Out,Regular Hours,Overtime Hours\n'
    const rows = logs.map((log) => {
      const { regular } = calcHours(log)
      return [
        log.employee?.name ?? '',
        log.date,
        formatDateTime(log.time_in),
        formatDateTime(log.time_out),
        regular,
        log.overtime_hours,
      ].join(',')
    })
    const csv = header + rows.join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `time-logs-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl font-bold mb-6">Time Logs</h1>

      <div className="bg-gray-800 rounded-xl p-4 mb-6 flex flex-col md:flex-row gap-3">
        <select
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
          className="flex-1 bg-gray-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Employees</option>
          {employees.map((emp) => (
            <option key={emp.id} value={emp.id}>
              {emp.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="bg-gray-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="bg-gray-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={exportCSV}
          className="bg-green-600 hover:bg-green-500 rounded-lg px-6 py-2 font-semibold transition-colors whitespace-nowrap"
        >
          Export CSV
        </button>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : (
        <div className="bg-gray-800 rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-400 border-b border-gray-700">
                <th className="p-3">Employee</th>
                <th className="p-3">Date</th>
                <th className="p-3">Time In</th>
                <th className="p-3">Time Out</th>
                <th className="p-3">Regular Hrs</th>
                <th className="p-3">OT Hrs</th>
                <th className="p-3">Photos</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => {
                const { regular } = calcHours(log)
                return (
                  <tr key={log.id} className="border-b border-gray-700 last:border-0">
                    <td className="p-3 font-semibold">{log.employee?.name}</td>
                    <td className="p-3">{log.date}</td>
                    <td className="p-3">{formatDateTime(log.time_in)}</td>
                    <td className="p-3">{formatDateTime(log.time_out)}</td>
                    <td className="p-3">{regular}</td>
                    <td className="p-3">
                      {log.is_overtime ? (
                        <span className="text-purple-400">{log.overtime_hours}</span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        {log.photo_in_path && photoUrls[log.photo_in_path] && (
                          <img src={photoUrls[log.photo_in_path]} alt="In" className="w-8 h-8 rounded object-cover" />
                        )}
                        {log.photo_out_path && photoUrls[log.photo_out_path] && (
                          <img src={photoUrls[log.photo_out_path]} alt="Out" className="w-8 h-8 rounded object-cover" />
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
