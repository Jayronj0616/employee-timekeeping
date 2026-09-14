'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import LogoutButton from '@/components/LogoutButton'

const LINKS = [
  { href: '/admin/dashboard', label: 'Dashboard' },
  { href: '/admin/employees', label: 'Employees' },
  { href: '/admin/logs', label: 'Logs' },
  { href: '/admin/payroll', label: 'Payroll' },
]

export default function AdminNav({ companyName }: { companyName: string }) {
  const pathname = usePathname()

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div>
        <p className="text-xs text-gray-500 uppercase tracking-wide">Admin</p>
        <h2 className="text-lg font-bold">{companyName}</h2>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {LINKS.map((link) => {
          const active = pathname === link.href
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                active ? 'bg-blue-600 text-white' : 'bg-gray-800 hover:bg-gray-700 text-gray-200'
              }`}
            >
              {link.label}
            </Link>
          )
        })}
        <LogoutButton />
      </div>
    </div>
  )
}
