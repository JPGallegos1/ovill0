begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('family-photos', 'family-photos', false, 3000000, array['image/jpeg', 'image/png', 'image/webp']);

alter table public.completions
  add constraint completions_photo_in_patient_folder check (
    photo_path ~ (
      '^' || patient_id::text || '/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}[.](jpg|png|webp)$'
    )
  );

create unique index completions_photo_path_idx
  on public.completions (photo_path)
  where photo_path is not null;

-- The family cannot read an object before its completion is inserted.
create function ovillo_private.check_completion_photo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'family-photos' and o.name = new.photo_path
  ) then
    raise exception using errcode = '23514', message = 'Completion photo does not exist';
  end if;

  return new;
end;
$$;

revoke all on function ovillo_private.check_completion_photo() from public, anon, authenticated;

create trigger check_completion_photo
after insert on public.completions
for each row when (new.photo_path is not null)
execute function ovillo_private.check_completion_photo();

grant insert (photo_path) on public.completions to authenticated;

-- Completion RLS already limits these rows to the patient's family and therapist.
create policy read_completion_photos on storage.objects for select to authenticated
  using (
    bucket_id = 'family-photos' and exists (
      select 1 from public.completions c where c.photo_path = storage.objects.name
    )
  );

commit;
