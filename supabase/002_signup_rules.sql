-- Правила регистрации (запустить один раз после schema.sql).
-- Врач: регистрируется сам (форма «Я врач, зарегистрироваться»).
-- Пациент: сам не регистрируется. Войти может, только если врач уже вписал его email в карточку.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  wants_doctor boolean := coalesce(new.raw_user_meta_data ->> 'signup_role', '') = 'doctor';
begin
  if not wants_doctor and not exists (
    select 1 from public.patients where lower(patient_email) = lower(new.email)
  ) then
    raise exception 'not_invited';
  end if;
  insert into public.profiles (id, email, role)
  values (new.id, new.email, case when wants_doctor then 'doctor' else 'patient' end)
  on conflict (id) do nothing;
  return new;
end $$;
