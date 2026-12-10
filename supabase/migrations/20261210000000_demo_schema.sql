begin;

create function public.app_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date;
$$;

revoke all on function public.app_today() from public, anon, authenticated;
grant execute on function public.app_today() to authenticated, service_role;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  role text not null check (role in ('therapist', 'family')),
  unique (id, role)
);

create table public.patients (
  id uuid primary key default gen_random_uuid(),
  full_name_enc text not null,
  display_initials text not null,
  age integer not null check (age >= 0),
  document_hash text,
  therapist_id uuid not null,
  family_id uuid not null unique,
  therapist_role text generated always as ('therapist'::text) stored,
  family_role text generated always as ('family'::text) stored,
  foreign key (therapist_id, therapist_role) references public.profiles (id, role),
  foreign key (family_id, family_role) references public.profiles (id, role)
);

comment on column public.patients.full_name_enc is
  'Server-encrypted name. Only the synthetic demo fixtures use temporary plaintext.';
comment on column public.patients.document_hash is
  'Salted document hash; never the original identifier.';

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  discipline text not null check (discipline in ('speech', 'ot', 'physio')),
  video_url text,
  duration_min integer not null default 5 check (duration_min > 0),
  description text
);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id),
  frequency text not null check (frequency in ('daily', '3x_week')),
  start_date date not null default public.app_today(),
  end_date date,
  check (end_date is null or end_date >= start_date),
  unique (id, patient_id)
);

create table public.completions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null,
  patient_id uuid not null references public.patients (id) on delete cascade,
  completed_on date not null default public.app_today(),
  note_enc text,
  photo_path text,
  created_at timestamptz not null default now(),
  foreign key (assignment_id, patient_id)
    references public.assignments (id, patient_id) on delete cascade,
  unique (assignment_id, completed_on),
  constraint completions_note_ciphertext check (
    octet_length(note_enc) <= 5377
    and note_enc ~ '^v1:[A-Za-z0-9_-]{16}:[A-Za-z0-9_-]{22}:[A-Za-z0-9_-]{2,}$'
  )
);

comment on column public.completions.note_enc is 'Optional AES-GCM ciphertext from the server.';

create index patients_therapist_id_idx on public.patients (therapist_id);
create index assignments_patient_id_idx on public.assignments (patient_id);
create index completions_patient_date_idx on public.completions (patient_id, completed_on);

create schema ovillo_private;
revoke all on schema ovillo_private from public, anon, authenticated;

-- One row per assignment/week makes the quota check atomic across transactions.
-- Count daily records too, so existing records remain counted if frequency changes.
create table ovillo_private.completion_weeks (
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  week_start date not null,
  completion_count integer not null,
  primary key (assignment_id, week_start)
);

create function ovillo_private.check_completion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned public.assignments%rowtype;
begin
  select a.* into strict assigned
  from public.assignments as a
  where a.id = new.assignment_id and a.patient_id = new.patient_id
  for share;

  if new.completed_on < assigned.start_date or new.completed_on > assigned.end_date then
    raise exception using errcode = '23514', message = 'Assignment is not active on the completion date';
  end if;

  insert into ovillo_private.completion_weeks as w (assignment_id, week_start, completion_count)
  values (
    new.assignment_id,
    new.completed_on - (extract(isodow from new.completed_on)::integer - 1),
    1
  )
  on conflict (assignment_id, week_start) do update
    set completion_count = w.completion_count + 1
    where assigned.frequency = 'daily' or w.completion_count < 3;

  if not found then
    raise exception using errcode = '23514', message = 'Assignment has reached its weekly completion limit';
  end if;

  return new;
end;
$$;

revoke all on function ovillo_private.check_completion() from public, anon, authenticated;

-- AFTER INSERT only counts rows actually inserted, including during a seed replay.
create trigger check_completion
after insert on public.completions
for each row execute function ovillo_private.check_completion();

create function ovillo_private.reject_completion_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception using errcode = '55000', message = 'Completion records are immutable';
end;
$$;

revoke all on function ovillo_private.reject_completion_changes() from public, anon, authenticated;

create trigger reject_completion_changes
before update or delete on public.completions
for each row execute function ovillo_private.reject_completion_changes();

create trigger reject_completion_truncate
before truncate on public.completions
for each statement execute function ovillo_private.reject_completion_changes();

alter table public.profiles enable row level security;
alter table public.patients enable row level security;
alter table public.exercises enable row level security;
alter table public.assignments enable row level security;
alter table public.completions enable row level security;

revoke all on public.profiles, public.patients, public.exercises, public.assignments, public.completions
  from public, anon, authenticated;
grant select on public.profiles, public.patients, public.exercises, public.assignments, public.completions
  to authenticated;
grant insert on public.assignments to authenticated;
grant insert (assignment_id, patient_id, note_enc) on public.completions to authenticated;

create policy own_profile on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy my_patients on public.patients for select to authenticated
  using (therapist_id = (select auth.uid()) or family_id = (select auth.uid()));

create policy exercise_library on public.exercises for select to authenticated
  using (true);

create policy read_assignments on public.assignments for select to authenticated
  using (exists (select 1 from public.patients p where p.id = assignments.patient_id));

create policy therapist_assigns on public.assignments for insert to authenticated
  with check (exists (
    select 1 from public.patients p
    where p.id = assignments.patient_id and p.therapist_id = (select auth.uid())
  ));

create policy read_completions on public.completions for select to authenticated
  using (exists (select 1 from public.patients p where p.id = completions.patient_id));

create policy family_completes on public.completions for insert to authenticated
  with check (
    completed_on = public.app_today()
    and exists (
      select 1 from public.patients p
      where p.id = completions.patient_id and p.family_id = (select auth.uid())
    )
    and exists (
      select 1 from public.assignments a
      where a.id = completions.assignment_id and a.patient_id = completions.patient_id
    )
  );

create view public.patient_adherence with (security_invoker = true) as
select
  stats.*,
  case when stats.expected_7d = 0 then 0
    else least(100, round(100.0 * stats.completions_7d / stats.expected_7d))::integer
  end as adherence_pct,
  stats.last_completed_on is null or stats.last_completed_on <= public.app_today() - 3 as at_risk
from (
  select p.id, p.display_initials, p.age, p.therapist_id,
    (select count(*) from public.completions c
      where c.patient_id = p.id
        and c.completed_on between public.app_today() - 6 and public.app_today()) as completions_7d,
    (select coalesce(sum(case a.frequency when 'daily' then 7 else 3 end), 0)
      from public.assignments a where a.patient_id = p.id) as expected_7d,
    (select max(c.completed_on) from public.completions c where c.patient_id = p.id) as last_completed_on
  from public.patients p
) as stats;

revoke all on public.patient_adherence from public, anon, authenticated;
grant select on public.patient_adherence to authenticated;

commit;
