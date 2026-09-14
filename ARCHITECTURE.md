# Architecture

A multi-tenant SaaS time-and-attendance product. One **owner** (the platform operator) sells access to multiple **clients**; each client gets an **admin** account scoped to their own **company** (tenant). Employees never log in — they clock in/out on a public, company-specific kiosk screen.

See `PROGRESS.md` for build status.

## Roles

| Role    | Created by             | Can access                                                                 |
|---------|-------------------------|-----------------------------------------------------------------------------|
| owner   | one-time seed script    | `/owner/**` — create/suspend client companies + their admin accounts. **Never** sees a client's employees, time logs, or payroll. |
| admin   | owner, via `/owner/dashboard` | `/admin/**` — their own company's employees, time logs, payroll. Nothing outside `company_id = <their company>`. |
| (employee) | admin, via kiosk name/PIN | The kiosk only (`/k/[slug]`) — no login, no dashboard access. |

## Data model

All tables live in the default Supabase Postgres schema, RLS enabled on every one.

- **companies** — `id`, `name`, `slug` (unique, used in the kiosk URL `/k/[slug]`), `is_active`, `created_at`
- **profiles** — `id` (= `auth.users.id`), `role` (`'owner' | 'admin'`), `company_id` (null for owner), `email`, `full_name`, `created_at`
- **employees** — as before (`name`, `pin`, `daily_rate`, `is_active`, `is_deleted`) **plus `company_id`**
- **time_logs** — as before (`employee_id`, `date`, `time_in`/`time_out`, overtime fields, photo URLs, lat/lng) **plus `company_id`** (denormalized from the employee, so RLS is a plain index match instead of a join)
- **payrolls** — as before **plus `company_id`**

## RLS policies (summary — full SQL in `supabase/migrations/0001_saas_schema.sql`)

- `employees` / `time_logs` / `payrolls`: only a signed-in `admin` whose `profiles.company_id` equals the row's `company_id` may select/insert/update/delete. No policy grants the `anon` role or the `owner` role access to these tables at all.
- `companies`: `owner` can read/write every row; an `admin` can read only the one row matching their own `company_id`.
- `profiles`: a user can always read their own row; `owner` can additionally read every `role='admin'` row (to list clients).

This closes a real gap in the previous version of this app, where every table was readable/writable by anyone holding the public anon key (there was no RLS at all).

## Kiosk security model

Employees are unauthenticated by design — they only ever see `/k/[slug]`. Because RLS above intentionally grants the `anon` role **zero** access to `employees`/`time_logs`, the kiosk cannot call Supabase directly from the browser. Instead it calls server-side route handlers under `app/api/kiosk/[slug]/**`, which:

1. Resolve `slug → company_id` server-side.
2. Use the Supabase **service-role** client (`lib/supabase/admin.ts`, server-only — never imported into a client component or shipped to the browser) to perform the PIN check / time-log write, scoped to that one `company_id`.
3. For photo capture, receive the captured frame from the browser and upload it server-side to Storage at `companyId/employeeId_type_timestamp.jpg`, returning the URL.

This means a kiosk device (or a malicious client) can only ever affect the one company its slug points to, and never needs any Supabase credentials of its own.

## Auth & routing

- `lib/supabase/client.ts` — browser Supabase client (anon key), for use in Client Components.
- `lib/supabase/server.ts` — `@supabase/ssr` server client for Server Components and Route Handlers, backed by the request's auth cookies.
- `lib/supabase/admin.ts` — service-role client. **Server-only.** Only ever imported from `app/api/**` route handlers, never from a page or client component.
- `proxy.ts` (Next.js 16's renamed middleware — see the breaking-changes note in `AGENTS.md`) resolves the session via the ssr server client, looks up `profiles.role`, and gates:
  - `/owner/**` → requires `role='owner'`, else redirect to `/login`
  - `/admin/**` → requires `role='admin'`, else redirect to `/login`
  - `/login` while already signed in → redirect to the role's dashboard
  - `/`, `/demo`, `/k/**` stay public.

## Route map

```
/                          landing page
/demo                      sandboxed fake-data demo (no Supabase calls)
/login                     unified Supabase Auth login
/k/[slug]                  public kiosk for one company
/owner/dashboard           list / create / suspend client companies
/admin/dashboard           today/weekly attendance view (company-scoped)
/admin/employees           employee CRUD (company-scoped)
/admin/logs                log table + CSV export (company-scoped)
/admin/payroll             payroll compute/history (company-scoped)
/api/owner/create-client   service-role: create auth user + company + profile
/api/owner/clients/[id]    suspend/reactivate a client
/api/kiosk/[slug]/*        PIN verify, clock in/out, find-or-create, photo upload
```

## Service layer

`lib/services/timekeeping.service.ts` is the single source of truth for PH-timezone date handling and regular/overtime hour math (`calcHours`). Pages must import from here rather than reimplementing it — the pre-rebuild version of this app had three slightly different copies of this logic across `app/admin/dashboard/page.tsx`, `app/admin/logs/page.tsx`, and the service file itself, which is what caused inconsistent hour totals between screens.

`lib/services/company.service.ts` holds owner-side company/profile operations.
