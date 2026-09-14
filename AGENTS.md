<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices. Notably: middleware is `proxy.ts` exporting `proxy()`, not `middleware.ts` exporting `middleware()`.
<!-- END:nextjs-agent-rules -->

# Project: multi-tenant employee timekeeping SaaS

Full architecture, data model, and RLS design: see `ARCHITECTURE.md`. Build status: see `PROGRESS.md` — check it before starting work and update it as phases complete.

## Conventions to follow

- **Never** query `employees`/`time_logs`/`payrolls` without a `company_id` filter from an admin page. RLS backs this up, but application code should not rely on RLS alone as the only isolation boundary — always scope queries explicitly.
- **Never** import `lib/supabase/admin.ts` (the service-role client) from anything other than an `app/api/**` route handler. It bypasses RLS entirely.
- Hour/overtime math and PH-timezone date handling live in `lib/services/timekeeping.service.ts` (`calcHours`, date helpers) — import from there, don't reimplement. This app previously had three inconsistent copies of the same calculation across different pages; don't reintroduce that.
- UI styling follows the existing dark theme conventions (see `ARCHITECTURE.md`'s route map and the admin pages themselves for concrete examples): `bg-gray-900` page background, `bg-gray-800` cards, `border-gray-700` dividers, `rounded-lg`/`rounded-xl`/`rounded-2xl` by component size, blue-600 primary / green-600 success / red-900 destructive buttons. Shared nav lives in `components/AdminNav.tsx` and `components/OwnerNav.tsx` — don't reimplement per page.
- Employees never authenticate. The kiosk (`/k/[slug]`) talks only to `app/api/kiosk/[slug]/**`, never directly to Supabase from the browser.
