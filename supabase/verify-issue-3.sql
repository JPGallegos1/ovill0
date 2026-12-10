-- Run against a disposable local Supabase/PostgreSQL database after the migration:
-- psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/verify-issue-3.sql
-- Fixtures and writes roll back. Authenticated blocks use the same role and JWT
-- subject settings as the Data API; this does not test login or HTTP.
begin;
set local plpgsql.check_asserts = on;
set local time zone 'Pacific/Kiritimati';

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000001', 'therapist-a@verify.ovillo.demo'),
  ('00000000-0000-4000-8000-000000000002', 'tomas@verify.ovillo.demo'),
  ('00000000-0000-4000-8000-000000000003', 'martina@verify.ovillo.demo'),
  ('00000000-0000-4000-8000-000000000004', 'therapist-b@verify.ovillo.demo'),
  ('00000000-0000-4000-8000-000000000005', 'family-b@verify.ovillo.demo');

insert into public.profiles (id, display_name, role) values
  ('00000000-0000-4000-8000-000000000001', 'Therapist A', 'therapist'),
  ('00000000-0000-4000-8000-000000000002', 'Family of Tomás', 'family'),
  ('00000000-0000-4000-8000-000000000003', 'Family of Martina', 'family'),
  ('00000000-0000-4000-8000-000000000004', 'Therapist B', 'therapist'),
  ('00000000-0000-4000-8000-000000000005', 'Family B', 'family');

-- Opaque fixtures use the ciphertext shape; this test never decrypts names.
insert into public.patients (id, full_name_enc, display_initials, age, therapist_id, family_id) values
  ('00000000-0000-4000-8000-000000000011', 'v1:AAAAAAAAAAAAAAAA:AAAAAAAAAAAAAAAAAAAAAA:AA', 'T.', 4,
   '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000012', 'v1:AAAAAAAAAAAAAAAA:AAAAAAAAAAAAAAAAAAAAAA:AA', 'M.', 5,
   '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000003'),
  ('00000000-0000-4000-8000-000000000013', 'v1:AAAAAAAAAAAAAAAA:AAAAAAAAAAAAAAAAAAAAAA:AA', 'P.', 6,
   '00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000005');

insert into public.exercises (id, title, discipline)
values ('00000000-0000-4000-8000-000000000021', 'Synthetic exercise', 'speech');

insert into public.assignments (id, patient_id, exercise_id, frequency, start_date, end_date) values
  ('00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000011',
   '00000000-0000-4000-8000-000000000021', 'daily', public.app_today() - 6, null),
  ('00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000012',
   '00000000-0000-4000-8000-000000000021', 'daily', public.app_today() - 6, null),
  ('00000000-0000-4000-8000-000000000033', '00000000-0000-4000-8000-000000000011',
   '00000000-0000-4000-8000-000000000021', 'daily', public.app_today(), public.app_today()),
  ('00000000-0000-4000-8000-000000000034', '00000000-0000-4000-8000-000000000013',
   '00000000-0000-4000-8000-000000000021', '3x_week', date '2020-01-06', null),
  ('00000000-0000-4000-8000-000000000035', '00000000-0000-4000-8000-000000000013',
   '00000000-0000-4000-8000-000000000021', 'daily', public.app_today() + 1, null),
  ('00000000-0000-4000-8000-000000000036', '00000000-0000-4000-8000-000000000013',
   '00000000-0000-4000-8000-000000000021', 'daily', public.app_today() - 6, public.app_today() - 1);

insert into public.completions (assignment_id, patient_id, completed_on)
select '00000000-0000-4000-8000-000000000031'::uuid, '00000000-0000-4000-8000-000000000011'::uuid, public.app_today() - offset_days
from generate_series(0, 6) as dates(offset_days)
union all
select '00000000-0000-4000-8000-000000000032'::uuid, '00000000-0000-4000-8000-000000000012'::uuid, public.app_today() - offset_days
from generate_series(4, 6) as dates(offset_days);

do $$
declare
  weekly constant uuid := '00000000-0000-4000-8000-000000000034';
  patient_b constant uuid := '00000000-0000-4000-8000-000000000013';
begin
  insert into public.completions (assignment_id, patient_id, completed_on)
  values (weekly, patient_b, '2020-01-06'), (weekly, patient_b, '2020-01-07');
  insert into public.completions (assignment_id, patient_id, completed_on)
  values (weekly, patient_b, '2020-01-07') on conflict do nothing;
  insert into public.completions (assignment_id, patient_id, completed_on)
  values (weekly, patient_b, '2020-01-12'), (weekly, patient_b, '2020-01-13');
  begin
    insert into public.completions (assignment_id, patient_id, completed_on)
    values (weekly, patient_b, '2020-01-08');
    raise exception 'Fourth completion in the same Monday–Sunday week was accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.completions (assignment_id, patient_id, completed_on)
    values (weekly, '00000000-0000-4000-8000-000000000012', '2020-01-14');
    raise exception 'An assignment accepted a completion for a different patient';
  exception when foreign_key_violation then null;
  end;
  begin
    update public.profiles set role = 'family' where id = '00000000-0000-4000-8000-000000000001';
    raise exception 'A patient therapist could switch to the family role';
  exception when foreign_key_violation then null;
  end;
  begin
    update public.completions set note_enc = null where assignment_id = weekly;
    raise exception 'A privileged session could update an existing completion';
  exception when object_not_in_prerequisite_state then null;
  end;
  begin
    delete from public.completions where assignment_id = weekly;
    raise exception 'A privileged session could delete an existing completion';
  exception when object_not_in_prerequisite_state then null;
  end;
end;
$$;

set local role anon;
do $$
begin
  assert not has_table_privilege('public.patients', 'select'), 'Anonymous patient read granted';
  assert not has_function_privilege('public.app_today()', 'execute'), 'Anonymous RPC access granted';
end;
$$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000003', true);
do $$
declare
  tomas constant uuid := '00000000-0000-4000-8000-000000000011';
  martina constant uuid := '00000000-0000-4000-8000-000000000012';
  tomas_assignment constant uuid := '00000000-0000-4000-8000-000000000031';
begin
  assert public.app_today() = (statement_timestamp() at time zone 'America/Argentina/Buenos_Aires')::date;
  assert exists (select 1 from public.patients where id = martina), 'Martina cannot see her own patient';
  assert exists (select 1 from public.completions where patient_id = martina), 'Martina cannot see her own records';
  assert not exists (select 1 from public.patients where id = tomas), 'Tomás patient leaked to Martina';
  assert not exists (select 1 from public.assignments where patient_id = tomas), 'Tomás assignments leaked to Martina';
  assert not exists (select 1 from public.completions where patient_id = tomas), 'Tomás completions leaked to Martina';
  assert not exists (select 1 from public.patient_adherence where id = tomas), 'Adherence view bypassed RLS';
  begin
    insert into public.completions (assignment_id, patient_id) values (tomas_assignment, martina);
    raise exception 'Another family could insert against or discover Tomás’s assignment';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.completions (assignment_id, patient_id) values (tomas_assignment, tomas);
    raise exception 'Another family could complete Tomás’s assignment';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.assignments (patient_id, exercise_id, frequency)
    values (martina, '00000000-0000-4000-8000-000000000021', 'daily');
    raise exception 'A family could create an assignment';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
do $$
declare
  tomas constant uuid := '00000000-0000-4000-8000-000000000011';
  pending constant uuid := '00000000-0000-4000-8000-000000000033';
  ciphertext constant text := 'v1:' || repeat('A', 16) || ':' || repeat('A', 22) || ':' || repeat('A', 5334);
  record_id uuid;
  record_date date;
  record_note text;
begin
  begin
    insert into public.completions (assignment_id, patient_id, completed_on)
    values (pending, tomas, public.app_today() - 1);
    raise exception 'A family could supply its own completion date';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.completions (assignment_id, patient_id, note_enc) values (pending, tomas, 'Plaintext note');
    raise exception 'Plaintext note was accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.completions (assignment_id, patient_id, note_enc) values (pending, tomas, ciphertext || 'A');
    raise exception 'Oversized ciphertext was accepted';
  exception when check_violation then null;
  end;

  insert into public.completions (assignment_id, patient_id, note_enc)
  values (pending, tomas, ciphertext)
  returning id, completed_on, note_enc into record_id, record_date, record_note;
  assert record_id is not null and record_date = public.app_today() and record_note = ciphertext,
    'A family could not insert and return the current-day completion';
  begin
    insert into public.completions (assignment_id, patient_id) values (pending, tomas);
    raise exception 'Duplicate completion was accepted';
  exception when unique_violation then null;
  end;
  begin
    update public.completions set note_enc = null where id = record_id;
    raise exception 'A family could update its record';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.completions where id = record_id;
    raise exception 'A family could delete its record';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000005', true);
do $$
declare
  patient_b constant uuid := '00000000-0000-4000-8000-000000000013';
begin
  begin
    insert into public.completions (assignment_id, patient_id)
    values ('00000000-0000-4000-8000-000000000035', patient_b);
    raise exception 'Not-yet-active assignment accepted a completion';
  exception when check_violation then null;
  end;
  begin
    insert into public.completions (assignment_id, patient_id)
    values ('00000000-0000-4000-8000-000000000036', patient_b);
    raise exception 'Expired assignment accepted a completion';
  exception when check_violation then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
do $$
declare
  tomas constant uuid := '00000000-0000-4000-8000-000000000011';
  martina constant uuid := '00000000-0000-4000-8000-000000000012';
  patient_b constant uuid := '00000000-0000-4000-8000-000000000013';
begin
  assert exists (
    select 1 from public.patient_adherence where id = tomas and not at_risk
      and last_completed_on = public.app_today()
      and completions_7d = 8 and expected_7d = 14 and adherence_pct = 57
  ), 'Tomás’s adherence or risk is incorrect';
  assert exists (
    select 1 from public.patient_adherence where id = martina and at_risk
      and last_completed_on = public.app_today() - 4
      and completions_7d = 3 and expected_7d = 7 and adherence_pct = 43
  ), 'Martina’s adherence or risk is incorrect';
  assert not exists (select 1 from public.patients where id = patient_b), 'Other therapist patient leaked';
  assert not exists (select 1 from public.assignments where patient_id = patient_b), 'Other therapist assignments leaked';
  assert not exists (select 1 from public.completions where patient_id = patient_b), 'Other therapist records leaked';
  begin
    insert into public.completions (assignment_id, patient_id)
    values ('00000000-0000-4000-8000-000000000032', martina);
    raise exception 'A therapist could record a family completion';
  exception when insufficient_privilege then null;
  end;
end;
$$;

rollback;
\echo Issue 3 database checks passed.
