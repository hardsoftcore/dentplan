-- Dentplan: база данных и правила доступа (Supabase).
-- Запустить один раз: Supabase → SQL Editor → вставить весь файл → Run.

-- 1. Профиль каждого, кто вошёл. Роль: doctor или patient.
--    Новые люди по умолчанию пациенты. Врачом делает только владелец проекта (см. конец файла).
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  role text not null default 'patient' check (role in ('doctor', 'patient')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
-- Политики на изменение нет: сам себе роль поменять нельзя.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_doctor()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'doctor');
$$;

-- 2. Пациенты. Карточка, зубная формула и планы лежат в data (JSON).
--    patient_email: почта пациента. Пациент, вошедший с этой почтой, видит только свою запись.
create table if not exists public.patients (
  id bigint generated always as identity primary key,
  doctor_id uuid not null default auth.uid() references auth.users on delete cascade,
  patient_email text,
  data jsonb not null default '{}'::jsonb,
  chosen smallint check (chosen between 0 and 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists patients_doctor_idx on public.patients (doctor_id);
create index if not exists patients_email_idx on public.patients (lower(patient_email));
alter table public.patients enable row level security;

-- Врач: видит и меняет только своих пациентов.
drop policy if exists "doctor manages own patients" on public.patients;
create policy "doctor manages own patients" on public.patients
  for all to authenticated
  using (doctor_id = (select auth.uid()) and (select public.is_doctor()))
  with check (doctor_id = (select auth.uid()) and (select public.is_doctor()));

-- Пациент: только читает свою запись (по подтверждённой почте входа).
drop policy if exists "patient reads own record" on public.patients;
create policy "patient reads own record" on public.patients
  for select to authenticated
  using (patient_email is not null
         and lower(patient_email) = lower((select auth.jwt() ->> 'email')));

-- Пациент может только выбрать вариант плана (0, 1, 2), больше ничего.
create or replace function public.choose_plan(pid bigint, variant smallint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if variant not between 0 and 2 then raise exception 'bad variant'; end if;
  update public.patients set chosen = variant, updated_at = now()
   where id = pid
     and lower(patient_email) = lower(auth.jwt() ->> 'email');
end $$;
revoke all on function public.choose_plan(bigint, smallint) from public, anon;
grant execute on function public.choose_plan(bigint, smallint) to authenticated;

-- 3. Сделать человека врачом (после того, как он один раз вошёл в приложение).
--    Заменить почту и запустить отдельно:
-- update public.profiles set role = 'doctor' where email = 'doctor@example.com';
