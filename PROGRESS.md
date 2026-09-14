# Rebuild Progress

Tracking the multi-tenant SaaS rebuild described in `ARCHITECTURE.md`. Update the checkbox and the "Notes" line for a phase as soon as it's done — this file is the source of truth for where the rebuild stands across sessions.

- [x] **1. Docs scaffolding** — `PROGRESS.md`, `ARCHITECTURE.md`, updated `AGENTS.md`/`README.md`.
- [x] **2. SQL migration** — `supabase/migrations/0001_saas_schema.sql`: `companies`/`profiles` tables, `company_id` on `employees`/`time_logs`/`payrolls`, RLS policies, storage bucket policy.
  - Notes: file written, **but not yet run against the Supabase project** — you must apply it via the Supabase SQL editor (Supabase CLI is installed locally but not linked to a project) before any auth/admin code will work end-to-end. It drops and recreates `employees`/`time_logs`/`payrolls`.
- [x] **3. Supabase client split** — `lib/supabase/{client,server,admin}.ts` added, old `lib/supabase.ts` removed. Also split the service layer: `lib/services/timekeeping.service.ts` (pure hour/date math + admin-side company-scoped CRUD), `lib/services/kiosk.service.ts` (server-only, used by kiosk API routes with an injected client + companyId), `lib/services/company.service.ts` (server-only, owner actions via the admin client).
- [x] **4. Auth & routing** — `app/login/page.tsx` (Supabase Auth email/password, redirects by role), rewritten `proxy.ts` (role-based gating for `/owner/**` and `/admin/**`, suspended-company sign-out). Old hardcoded-PIN `app/admin/login/page.tsx` removed.
  - Notes: still needs `SUPABASE_SERVICE_ROLE_KEY` added to `.env.local` (used by `lib/supabase/admin.ts`) — ask the user for it before the owner portal / kiosk API routes can be tested.
- [x] **5. Owner portal** — `app/owner/dashboard/page.tsx`, `app/api/owner/clients/route.ts` (GET list, POST create), `app/api/owner/clients/[id]/route.ts` (PATCH suspend/reactivate). Each route independently re-checks `role==='owner'` server-side.
- [x] **6. Admin portal redesign** — `app/admin/{dashboard,employees,logs,payroll}/page.tsx` all company-scoped via `useAdminCompany()`, every query/insert filtered/tagged with `company_id`. Duplicated hours-calc logic (three disagreeing versions across dashboard/logs/service) consolidated into `lib/services/timekeeping.service.ts`. Shared `components/AdminNav.tsx` + `app/admin/layout.tsx` replace the per-page nav/shell duplication.
- [x] **7. Kiosk rebuild** — `app/k/[slug]/page.tsx` (Server Component, resolves slug→company) + `KioskClient.tsx`, `app/api/kiosk/[slug]/{verify-pin,find-or-create,today,clock-in,clock-out}/route.ts` (each independently re-resolves slug→company and 404s if inactive/missing — the whole tenant-isolation boundary for unauthenticated kiosk traffic), restyled capture step (viewfinder overlay + flash + checkmark) as the "biometric" beat. `lib/camera.ts`'s `uploadPhoto` removed — photo upload now happens server-side in the clock-in/out routes via the service-role client into the private `time-log-photos` bucket.
- [x] **8. Landing page** — `app/page.tsx`, product named "Presently" (no brand name was given — revisit if you want something else). Hero, feature grid, mockup panel, CTAs to `/demo` and `/login`.
- [x] **9. Demo** — `app/demo/page.tsx`, fully client-side sandboxed kiosk+dashboard walkthrough with 4 seeded fake employees, zero Supabase/API calls. Uses simplified status badges rather than the real PH-timezone late-cutoff logic.
- [x] **10. Owner account seeding** — `scripts/seed-owner.mjs` (idempotent: creates or updates-in-place), run via `node --env-file=.env.local scripts/seed-owner.mjs <email> <password>`. Owner account live: `jayronj162001@gmail.com`.
- [x] **11. Cleanup & verification** — `npx tsc --noEmit` clean, `npm run lint` clean (0 errors — only pre-existing `<img>` LCP warnings on photo thumbnails), `npm run build` succeeds and lists every expected route (landing, demo, login, admin/*, owner/dashboard, k/[slug], api/owner/*, api/kiosk/[slug]/*). Removed the now-unused `bcryptjs`/`@types/bcryptjs` deps.
  - Browser smoke-test done for the parts that don't need live Supabase data: `/` (landing), `/demo` (clicked a full PIN → simulated capture → clock-in cycle, dashboard panel updated live), `/login` (renders correctly) — all clean, no console errors. Also fixed the leftover "Create Next App" browser-tab title/description in `app/layout.tsx`.
  - **Full authenticated click-through done and passing**, live against the real Supabase project: signed in as owner (`jayronj162001@gmail.com`) → created a test client company via `/owner/dashboard` → generated admin credentials + kiosk link worked → signed in as that admin → landed in a correctly empty (company-scoped) `/admin/dashboard` → added a test employee → used `/k/test-company` (PIN entry, live-webcam "biometric" capture animation, clock-in) → record appeared back on the admin dashboard with a working signed-URL photo thumbnail and a "Late" status badge. Test company/employee/time-log/auth-user were all deleted afterward via SQL + `scripts/delete-user.mjs` to leave the project clean.

## Live setup status
- `SUPABASE_SERVICE_ROLE_KEY` — added to `.env.local`.
- `supabase/migrations/0001_saas_schema.sql` — run against the real project (`mbcrlilgosmuknafvshx`); all 5 tables + RLS + storage bucket confirmed live.
- Owner account — live: `jayronj162001@gmail.com`.
- End-to-end flow (owner → client → admin → kiosk → dashboard) — verified working against the real database, then cleaned up.
- Pushed to `origin/main` (GitHub: `Jayronj0616/employee-timekeeping`).
- **Deployed to Vercel production**: https://employee-timekeeping.vercel.app — env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) set and verified in the Vercel project (`jayronj0616s-projects/employee-timekeeping`), owner login re-checked live on the deployed URL after deploying.

**The app is fully built, verified, and live.** Nothing left blocking; only the follow-ups below are worth a look if they matter to you.

## Known follow-ups (not blocking, revisit later if relevant)
- Landing page product name "Presently" was picked with no branding input from you — say the word if you want something else.
- `/demo`'s attendance-status logic is simplified vs. the real app's PH-timezone late-cutoff rule; only worth reconciling if that mismatch actually bothers you in practice.
- `scripts/seed-owner.mjs` and `scripts/delete-user.mjs` are small reusable admin utilities left in the repo (both idempotent/safe to re-run) — useful if you ever need another owner account or to clean up a test account again.
