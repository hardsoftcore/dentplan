-- Задать пароль и сделать человека врачом без писем на почту.
-- Заменить ПОЧТУ и ПАРОЛЬ (оба в кавычках) и нажать Run.
update auth.users
   set encrypted_password = extensions.crypt('ПАРОЛЬ', extensions.gen_salt('bf')),
       email_confirmed_at = coalesce(email_confirmed_at, now())
 where lower(email) = lower('ПОЧТА');

insert into public.profiles (id, email, role)
select id, email, 'doctor' from auth.users where lower(email) = lower('ПОЧТА')
on conflict (id) do update set role = 'doctor';

select email, role from public.profiles;
