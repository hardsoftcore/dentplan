-- Профіль лікаря (запустити один раз).
-- Дані профілю в колонці info. Змінювати можна лише свій профіль і лише info (роль змінити не можна).
alter table public.profiles add column if not exists info jsonb not null default '{}'::jsonb;

revoke update on public.profiles from authenticated;
grant update (info) on public.profiles to authenticated;

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Фото лікаря: закритий кошик, кожен бачить і змінює лише свою папку.
insert into storage.buckets (id, name, public, file_size_limit)
values ('doctor-photos', 'doctor-photos', false, 5242880)
on conflict (id) do nothing;

drop policy if exists "own photo read" on storage.objects;
create policy "own photo read" on storage.objects for select to authenticated
  using (bucket_id = 'doctor-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "own photo add" on storage.objects;
create policy "own photo add" on storage.objects for insert to authenticated
  with check (bucket_id = 'doctor-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "own photo change" on storage.objects;
create policy "own photo change" on storage.objects for update to authenticated
  using (bucket_id = 'doctor-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "own photo delete" on storage.objects;
create policy "own photo delete" on storage.objects for delete to authenticated
  using (bucket_id = 'doctor-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

select email, role, info from public.profiles;
