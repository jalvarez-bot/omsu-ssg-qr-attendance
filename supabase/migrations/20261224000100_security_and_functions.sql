-- =============================================================================
-- OMSU SSG QR Attendance: Milestone 1, part 2 of 2
-- Row Level Security, privileges and the server-side functions.
-- Accounts (profiles + login users) are created only by Edge Functions using the
-- secret key (Milestone 2), so no client policy allows writing to profiles.
-- =============================================================================

-- ---------- Helper functions used by the policies ----------------------------
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create function private.is_active_user() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.active);
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.active and p.role = 'ADMIN'
  );
$$;

revoke execute on function private.is_active_user(), private.is_admin() from public, anon;
grant  execute on function private.is_active_user(), private.is_admin() to authenticated;

-- ---------- Turn on RLS everywhere (no policy = no access) -------------------
alter table public.profiles   enable row level security;
alter table public.students   enable row level security;
alter table public.student_qr enable row level security;
alter table public.events     enable row level security;
alter table public.attendance enable row level security;
alter table public.scan_log   enable row level security;

-- ---------- Privileges: least privilege, on top of RLS -----------------------
revoke all on public.profiles, public.students, public.student_qr,
              public.events, public.attendance, public.scan_log
  from anon, authenticated;

grant select on public.profiles   to authenticated;
grant select, insert on public.students to authenticated;
grant update (full_name, course, year_level, section, active) on public.students to authenticated;
grant select on public.student_qr to authenticated;
grant select, insert, update, delete on public.events to authenticated;
grant select on public.attendance, public.scan_log to authenticated;

-- ---------- Policies ---------------------------------------------------------
-- profiles: you can read your own row; admins can read all.
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

-- students: admins only (scanners learn a student's name only through record_scan).
create policy students_select on public.students for select to authenticated
  using ((select private.is_admin()));
create policy students_insert on public.students for insert to authenticated
  with check ((select private.is_admin()));
create policy students_update on public.students for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- student_qr: admins can read tokens (to print cards); nobody writes directly.
create policy student_qr_select on public.student_qr for select to authenticated
  using ((select private.is_admin()));

-- events: any active officer can see them; only admins change them.
create policy events_select on public.events for select to authenticated
  using ((select private.is_active_user()));
create policy events_insert on public.events for insert to authenticated
  with check ((select private.is_admin()));
create policy events_update on public.events for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy events_delete on public.events for delete to authenticated
  using ((select private.is_admin()));

-- attendance and scan_log: admins read; writes happen only inside record_scan().
create policy attendance_select on public.attendance for select to authenticated
  using ((select private.is_admin()));
create policy scan_log_select on public.scan_log for select to authenticated
  using ((select private.is_admin()));

-- ---------- record_scan(): the only way attendance is written ----------------
create function public.record_scan(p_mode public.scan_mode, p_payload text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid     uuid := auth.uid();
  v_event   public.events%rowtype;
  v_student public.students%rowtype;
  v_att     public.attendance%rowtype;
  v_parts   text[];
  v_result  public.scan_result;
begin
  if not private.is_active_user() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  select * into v_event from public.events where status = 'open';
  if v_event.id is null then
    insert into public.scan_log (mode, result, scanned_by) values (p_mode, 'no-open-event', v_uid);
    return jsonb_build_object('result', 'no-open-event');
  end if;

  -- Payload format: OMSU-SSG|v1|<student id>|<token>
  v_parts := string_to_array(coalesce(p_payload, ''), '|');
  if length(coalesce(p_payload, '')) <= 120
     and cardinality(v_parts) = 4 and v_parts[1] = 'OMSU-SSG' and v_parts[2] = 'v1' then
    select s.* into v_student
      from public.students s
      join public.student_qr q on q.student_id = s.student_id
     where s.student_id = v_parts[3] and q.token = v_parts[4];
  end if;

  if v_student.student_id is null then
    v_result := 'invalid';
  elsif not v_student.active then
    v_result := 'inactive-student';
  elsif p_mode = 'in' then
    insert into public.attendance (event_id, student_id, time_in, in_by)
    values (v_event.id, v_student.student_id, now(), v_uid)
    on conflict (event_id, student_id) do nothing
    returning * into v_att;
    if found then
      v_result := 'in-ok';
    else
      select * into v_att from public.attendance
       where event_id = v_event.id and student_id = v_student.student_id;
      v_result := 'duplicate-in';
    end if;
  else
    update public.attendance
       set time_out = now(), out_by = v_uid
     where event_id = v_event.id and student_id = v_student.student_id and time_out is null
    returning * into v_att;
    if found then
      v_result := 'out-ok';
    else
      select * into v_att from public.attendance
       where event_id = v_event.id and student_id = v_student.student_id;
      v_result := case when v_att.id is null then 'no-checkin' else 'already-out' end;
    end if;
  end if;

  insert into public.scan_log (event_id, student_id, mode, result, scanned_by)
  values (v_event.id, v_student.student_id, p_mode, v_result, v_uid);

  return jsonb_build_object(
    'result',   v_result,
    'event',    jsonb_build_object('id', v_event.id, 'name', v_event.name),
    'student',  case when v_student.student_id is null then null else jsonb_build_object(
                  'id', v_student.student_id, 'full_name', v_student.full_name,
                  'course', v_student.course, 'year_level', v_student.year_level,
                  'section', v_student.section) end,
    'time_in',  v_att.time_in,
    'time_out', v_att.time_out
  );
end $$;

-- ---------- Admin-only helpers ----------------------------------------------
-- Issue a new QR token; the old printed card stops working immediately.
create function public.regenerate_qr(p_student_id text) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_version integer;
begin
  if not private.is_admin() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  update public.student_qr
     set token = replace(gen_random_uuid()::text, '-', ''), version = version + 1, issued_at = now()
   where student_id = p_student_id
  returning version into v_version;
  if v_version is null then
    raise exception 'Unknown student' using errcode = 'P0002';
  end if;
  return v_version;
end $$;

-- Open one event and close any other that is open (atomic).
create function public.open_event(p_event_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  update public.events set status = 'closed' where status = 'open' and id <> p_event_id;
  update public.events set status = 'open' where id = p_event_id;
  if not found then
    raise exception 'Unknown event' using errcode = 'P0002';
  end if;
end $$;

-- ---------- Who may call the functions --------------------------------------
revoke execute on function public.record_scan(public.scan_mode, text), public.regenerate_qr(text),
                           public.open_event(uuid) from public, anon;
grant  execute on function public.record_scan(public.scan_mode, text), public.regenerate_qr(text),
                           public.open_event(uuid) to authenticated;
