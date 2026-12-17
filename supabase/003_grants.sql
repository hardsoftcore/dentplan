-- Доступ приложения к таблицам (в новых проектах Supabase его нужно выдать явно).
-- Кто что видит, всё равно решают правила RLS из schema.sql.
grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.patients to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_doctor() to authenticated;
grant execute on function public.choose_plan(bigint, smallint) to authenticated;

select email, role from public.profiles;
