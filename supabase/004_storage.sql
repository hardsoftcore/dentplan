-- Сховище файлів пацієнтів (запустити один раз).
-- Закритий кошик patient-files, до 50 МБ на файл. Файли лежать у папці з номером пацієнта.
insert into storage.buckets (id, name, public, file_size_limit)
values ('patient-files', 'patient-files', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

-- Лікар: усе зі своїми пацієнтами. Пацієнт: лише читати свої файли.
create or replace function public.can_access_patient_folder(folder text, for_write boolean)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.patients p
    where p.id::text = folder
      and ((p.doctor_id = auth.uid() and public.is_doctor())
           or (not for_write and lower(p.patient_email) = lower(auth.jwt() ->> 'email'))));
$$;
grant execute on function public.can_access_patient_folder(text, boolean) to authenticated;

drop policy if exists "patient files read" on storage.objects;
create policy "patient files read" on storage.objects for select to authenticated
  using (bucket_id = 'patient-files' and public.can_access_patient_folder((storage.foldername(name))[1], false));

drop policy if exists "patient files add" on storage.objects;
create policy "patient files add" on storage.objects for insert to authenticated
  with check (bucket_id = 'patient-files' and public.can_access_patient_folder((storage.foldername(name))[1], true));

drop policy if exists "patient files change" on storage.objects;
create policy "patient files change" on storage.objects for update to authenticated
  using (bucket_id = 'patient-files' and public.can_access_patient_folder((storage.foldername(name))[1], true));

drop policy if exists "patient files delete" on storage.objects;
create policy "patient files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'patient-files' and public.can_access_patient_folder((storage.foldername(name))[1], true));

select id, public, file_size_limit from storage.buckets;
