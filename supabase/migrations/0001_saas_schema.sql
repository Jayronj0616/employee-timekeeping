-- Multi-tenant SaaS schema rebuild.
-- Run this once, in full, in the Supabase SQL editor (or via `supabase db push`
-- once the project is linked). This intentionally DROPS the existing
-- employees/time_logs/payrolls tables and recreates them with company_id —
-- confirmed clean-rebuild, no data migration.

create extension if not exists pgcrypto;

-- ── companies ──────────────────────────────────────────────────────────────
create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ── profiles (one row per Supabase Auth user) ───────────────────────────────
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin')),
  company_id uuid references companies(id) on delete cascade,
  email text not null,
  full_name text,
  created_at timestamptz not null default now()
);

-- Security-definer helpers so RLS policies can check the caller's role/company
-- without recursively re-triggering RLS on `profiles` itself.
create or replace function auth_role() returns text
language sql security definer stable
set search_path = public
as $$
  select role from profiles where id = auth.uid()
$$;

create or replace function auth_company_id() returns uuid
language sql security definer stable
set search_path = public
as $$
  select company_id from profiles where id = auth.uid()
$$;

-- ── app tables (clean rebuild with company_id) ──────────────────────────────
drop table if exists payrolls cascade;
drop table if exists time_logs cascade;
drop table if exists employees cascade;

create table employees (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  name text not null,
  pin text not null,
  daily_rate numeric not null default 0,
  is_active boolean not null default true,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  unique (company_id, pin)
);

create table time_logs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  date date not null,
  time_in timestamptz,
  time_out timestamptz,
  is_overtime boolean not null default false,
  overtime_hours numeric not null default 0,
  is_deleted boolean not null default false,
  -- object paths in the private 'time-log-photos' bucket, not public URLs — see storage section below
  photo_in_path text,
  photo_out_path text,
  lat_in double precision,
  lng_in double precision,
  lat_out double precision,
  lng_out double precision,
  created_at timestamptz not null default now()
);

create table payrolls (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  week_start date not null,
  week_end date not null,
  days_worked numeric not null default 0,
  regular_hours numeric not null default 0,
  overtime_hours numeric not null default 0,
  daily_rate numeric not null default 0,
  regular_pay numeric not null default 0,
  overtime_pay numeric not null default 0,
  total_salary numeric not null default 0,
  created_at timestamptz not null default now(),
  unique (employee_id, week_start)
);

create index on employees (company_id);
create index on time_logs (company_id);
create index on time_logs (employee_id, date);
create index on payrolls (company_id);

-- ── RLS ──────────────────────────────────────────────────────────────────
alter table companies enable row level security;
alter table profiles enable row level security;
alter table employees enable row level security;
alter table time_logs enable row level security;
alter table payrolls enable row level security;

-- companies: owner manages all, admin reads only their own
create policy "owner full access to companies" on companies
  for all
  using (auth_role() = 'owner')
  with check (auth_role() = 'owner');

create policy "admin reads own company" on companies
  for select
  using (auth_role() = 'admin' and id = auth_company_id());

-- profiles: everyone reads their own row; owner also reads client (admin) rows
create policy "read own profile" on profiles
  for select
  using (id = auth.uid());

create policy "owner reads admin profiles" on profiles
  for select
  using (auth_role() = 'owner' and role = 'admin');

-- employees / time_logs / payrolls: admin only, scoped to their own company.
-- No policy grants owner or anon access to any of these three tables —
-- the kiosk and the owner's client-creation flow both go through server-side
-- API routes using the service-role key instead (see ARCHITECTURE.md).
create policy "admin manages own company employees" on employees
  for all
  using (auth_role() = 'admin' and company_id = auth_company_id())
  with check (auth_role() = 'admin' and company_id = auth_company_id());

create policy "admin manages own company time_logs" on time_logs
  for all
  using (auth_role() = 'admin' and company_id = auth_company_id())
  with check (auth_role() = 'admin' and company_id = auth_company_id());

create policy "admin manages own company payrolls" on payrolls
  for all
  using (auth_role() = 'admin' and company_id = auth_company_id())
  with check (auth_role() = 'admin' and company_id = auth_company_id());

-- ── storage ──────────────────────────────────────────────────────────────
-- Private bucket — kiosk uploads go through the service-role client server-side
-- (bypasses RLS). Admins can view their own company's photos in the dashboard.
insert into storage.buckets (id, name, public)
values ('time-log-photos', 'time-log-photos', false)
on conflict (id) do nothing;

create policy "admin reads own company photos" on storage.objects
  for select
  using (
    bucket_id = 'time-log-photos'
    and auth_role() = 'admin'
    and (storage.foldername(name))[1] = auth_company_id()::text
  );
