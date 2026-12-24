-- =============================================================================
-- OMSU SSG QR Attendance: Milestone 1, part 1 of 2
-- Tables, constraints, indexes and triggers. Security rules are in part 2.
-- =============================================================================

-- ---------- Types ------------------------------------------------------------
create type public.app_role     as enum ('ADMIN', 'SCANNER');
create type public.event_status as enum ('open', 'closed');
create type public.scan_mode    as enum ('in', 'out');
create type public.scan_result  as enum (
  'in-ok', 'out-ok', 'duplicate-in', 'already-out', 'no-checkin',
  'invalid', 'inactive-student', 'no-open-event'
);

-- ---------- Officer accounts (one row per login, linked to Supabase Auth) ----
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  username   text not null unique check (username ~ '^[a-z0-9_.]{3,30}$'),
  full_name  text not null check (length(btrim(full_name)) >= 3),
  role       public.app_role not null default 'SCANNER',
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- Student master list ----------------------------------------------
create table public.students (
  student_id text primary key check (student_id ~ '^\d{4}-\d{5}$'),
  full_name  text not null check (length(btrim(full_name)) >= 3),
  course     text not null default '—' check (length(btrim(course)) > 0),
  year_level smallint not null check (year_level between 1 and 4),
  section    text not null check (length(btrim(section)) > 0 and section = upper(btrim(section))),
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Secret QR credential (kept apart so scanners can never read it) --
create table public.student_qr (
  student_id text primary key references public.students (student_id) on delete cascade,
  token      text not null default replace(gen_random_uuid()::text, '-', ''),
  version    integer not null default 1,
  issued_at  timestamptz not null default now()
);

-- ---------- Events -----------------------------------------------------------
create table public.events (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(btrim(name)) >= 3),
  event_date date not null,
  status     public.event_status not null default 'closed',
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

-- At most one event can be open at any time.
create unique index events_one_open on public.events ((true)) where status = 'open';

-- ---------- Attendance (one row per student per event) -----------------------
create table public.attendance (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.events (id) on delete restrict,
  student_id text not null references public.students (student_id) on delete restrict,
  time_in    timestamptz not null default now(),
  time_out   timestamptz,
  in_by      uuid references public.profiles (id) on delete set null,
  out_by     uuid references public.profiles (id) on delete set null,
  unique (event_id, student_id),
  check (time_out is null or time_out >= time_in)
);
create index attendance_student_id_idx on public.attendance (student_id);

-- ---------- Scan log (every attempt, including invalid ones) -----------------
create table public.scan_log (
  id         bigint generated always as identity primary key,
  event_id   uuid references public.events (id) on delete set null,
  student_id text,
  mode       public.scan_mode not null,
  result     public.scan_result not null,
  scanned_by uuid references public.profiles (id) on delete set null,
  scanned_at timestamptz not null default now()
);
create index scan_log_event_id_idx   on public.scan_log (event_id);
create index scan_log_scanned_by_idx on public.scan_log (scanned_by);

-- ---------- Internal helpers and triggers (private schema is not exposed) ----
create schema if not exists private;

create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger students_set_updated_at
  before update on public.students
  for each row execute function private.set_updated_at();

-- Every new student automatically receives a QR credential.
create function private.create_student_qr() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.student_qr (student_id) values (new.student_id);
  return new;
end $$;

create trigger students_create_qr
  after insert on public.students
  for each row execute function private.create_student_qr();
