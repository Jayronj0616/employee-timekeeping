'use client'

import { createContext, useContext, type ReactNode } from 'react'

interface AdminCompany {
  companyId: string
  companyName: string
}

const AdminCompanyContext = createContext<AdminCompany | null>(null)

export function AdminCompanyProvider({ value, children }: { value: AdminCompany; children: ReactNode }) {
  return <AdminCompanyContext.Provider value={value}>{children}</AdminCompanyContext.Provider>
}

/** Company scope for the signed-in admin. Use for every employees/time_logs/payrolls query. */
export function useAdminCompany(): AdminCompany {
  const ctx = useContext(AdminCompanyContext)
  if (!ctx) throw new Error('useAdminCompany must be used within AdminCompanyProvider (app/admin/layout.tsx)')
  return ctx
}
