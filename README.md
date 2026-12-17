# Dentplan

Веб-приложение для врача: карточка пациента, зубная формула (32 зуба, FDI), три варианта плана лечения и экран для пациента.

- Без сборки: обычные `index.html`, `app.js`, `style.css`. Можно выложить на GitHub Pages.
- Вход: Google или ссылка на почту (Supabase Auth).
- Роли: `doctor` и `patient` в таблице `profiles`. Новый человек по умолчанию пациент.
- Доступ (Row Level Security): врач видит только своих пациентов; пациент видит только запись, где `patient_email` совпадает с его почтой входа, и может только выбрать вариант плана.
- Файлы (фото, КТ, STL) пока не загружаются, это следующий шаг.

## Запуск

1. Supabase: создать проект, в SQL Editor выполнить `supabase/schema.sql`.
2. Supabase → Authentication → Sign In / Providers: включить Email и Google (Client ID и Secret из Google Cloud).
3. Supabase → Authentication → URL Configuration: Site URL и Redirect URLs = адрес сайта.
4. Вписать `SUPABASE_URL` и anon key в `config.js`.
5. Войти один раз, затем сделать себя врачом:
   `update public.profiles set role = 'doctor' where email = '...';`

Без ключей приложение открывается в демо-режиме на выдуманных данных.

Локально: `python3 -m http.server` и открыть http://localhost:8000.
