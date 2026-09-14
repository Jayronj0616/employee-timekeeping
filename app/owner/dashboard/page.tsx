'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Company, Profile } from '@/types'

type ClientRow = Company & { admin: Profile | null }

interface CreatedCredentials {
  companyName: string
  slug: string
  adminEmail: string
  adminPassword: string
}

export default function OwnerDashboardPage() {
  const [clients, setClients] = useState<ClientRow[] | null>(null)
  const [loadError, setLoadError] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [companyName, setCompanyName] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [adminFullName, setAdminFullName] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [created, setCreated] = useState<CreatedCredentials | null>(null)

  const [copiedSlug, setCopiedSlug] = useState<string | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  async function loadClients() {
    try {
      const res = await fetch('/api/owner/clients')
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Failed to load clients')
      setClients(body.clients as ClientRow[])
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load clients')
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadClients()
  }, [])

  function kioskUrl(slug: string) {
    if (typeof window === 'undefined') return `/k/${slug}`
    return `${window.location.origin}/k/${slug}`
  }

  async function copyKioskLink(slug: string) {
    try {
      await navigator.clipboard.writeText(kioskUrl(slug))
      setCopiedSlug(slug)
      setTimeout(() => setCopiedSlug(null), 1500)
    } catch {
      // clipboard access denied — ignore, link is still visible on screen
    }
  }

  async function toggleActive(client: ClientRow) {
    setTogglingId(client.id)
    try {
      const res = await fetch(`/api/owner/clients/${client.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !client.is_active }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Failed to update client')
      setClients((prev) =>
        prev
          ? prev.map((c) => (c.id === client.id ? { ...c, is_active: !client.is_active } : c))
          : prev
      )
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to update client')
    } finally {
      setTogglingId(null)
    }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    setFormError('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/owner/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          adminEmail,
          adminPassword,
          adminFullName: adminFullName || undefined,
        }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Failed to create client')

      setCreated({
        companyName,
        slug: body.company.slug,
        adminEmail,
        adminPassword,
      })
      setCompanyName('')
      setAdminEmail('')
      setAdminPassword('')
      setAdminFullName('')
      setShowForm(false)
      await loadClients()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create client')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {created && (
        <div className="bg-green-900/30 border border-green-700 rounded-xl p-5">
          <p className="font-semibold text-green-400 mb-2">
            Credentials created — share these with {created.companyName}
          </p>
          <div className="text-sm text-gray-200 flex flex-col gap-1">
            <p>Email: <span className="font-mono">{created.adminEmail}</span></p>
            <p>Password: <span className="font-mono">{created.adminPassword}</span></p>
            <p>Kiosk link: <span className="font-mono break-all">{kioskUrl(created.slug)}</span></p>
          </div>
          <button
            onClick={() => setCreated(null)}
            className="mt-3 bg-gray-700 hover:bg-gray-600 rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="bg-gray-800 rounded-xl p-4">
        <button
          onClick={() => setShowForm((v) => !v)}
          className="bg-blue-600 hover:bg-blue-500 rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
        >
          {showForm ? 'Cancel' : '+ New Client'}
        </button>

        {showForm && (
          <form onSubmit={handleCreate} className="flex flex-col gap-4 mt-4 max-w-md">
            <div>
              <label className="text-sm text-gray-400 block mb-1">Company name</label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full bg-gray-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Admin email</label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="w-full bg-gray-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Admin password</label>
              <input
                type="text"
                required
                minLength={6}
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                className="w-full bg-gray-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Admin full name (optional)</label>
              <input
                type="text"
                value={adminFullName}
                onChange={(e) => setAdminFullName(e.target.value)}
                className="w-full bg-gray-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {formError && <p className="text-red-400 text-sm">{formError}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="bg-green-600 hover:bg-green-500 disabled:opacity-50 rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
            >
              {submitting ? 'Creating…' : 'Create client'}
            </button>
          </form>
        )}
      </div>

      {loadError && <p className="text-red-400 text-sm">{loadError}</p>}

      <div className="bg-gray-800 rounded-xl overflow-hidden">
        {clients === null && !loadError && (
          <p className="p-4 text-gray-400 text-sm">Loading clients…</p>
        )}
        {clients?.length === 0 && (
          <p className="p-4 text-gray-400 text-sm">No clients yet — create one above.</p>
        )}
        {clients?.map((client) => (
          <div
            key={client.id}
            className="flex flex-col md:flex-row md:items-center gap-3 p-4 border-b border-gray-700 last:border-0"
          >
            <div className="flex-1">
              <p className="font-semibold">{client.name}</p>
              <p className="text-sm text-gray-400">{client.admin?.email ?? 'No admin account'}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-gray-500 font-mono break-all">{kioskUrl(client.slug)}</span>
                <button
                  onClick={() => copyKioskLink(client.slug)}
                  className="text-xs text-blue-400 underline"
                >
                  {copiedSlug === client.slug ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>

            <span
              className={`text-xs px-2 py-1 rounded-full self-start ${
                client.is_active ? 'bg-green-900 text-green-400' : 'bg-gray-700 text-gray-400'
              }`}
            >
              {client.is_active ? 'Active' : 'Suspended'}
            </span>

            <button
              onClick={() => toggleActive(client)}
              disabled={togglingId === client.id}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${
                client.is_active
                  ? 'bg-red-900 hover:bg-red-800'
                  : 'bg-gray-700 hover:bg-gray-600'
              }`}
            >
              {togglingId === client.id ? '...' : client.is_active ? 'Suspend' : 'Reactivate'}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
