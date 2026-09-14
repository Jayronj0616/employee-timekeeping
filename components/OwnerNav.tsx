'use client'

import LogoutButton from '@/components/LogoutButton'

export default function OwnerNav() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div>
        <p className="text-xs text-gray-500 uppercase tracking-wide">Owner</p>
        <h2 className="text-lg font-bold">Client accounts</h2>
      </div>
      <LogoutButton />
    </div>
  )
}
