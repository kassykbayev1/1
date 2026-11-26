-- =====================================================================
-- Тестовые данные. Загружаются командой:  npx supabase db reset
-- ВНИМАНИЕ: db reset стирает локальную базу и создаёт её заново.
--
-- Тестовые сотрудники (пароль у всех: test1234):
--   director@test.kz   — Директор + Технолог
--   sales1@test.kz     — Продажи (Айгерим)
--   sales2@test.kz     — Продажи (Ерлан)
--   zakup@test.kz      — Закупки
--   master@test.kz     — Производство (мастер)
--   sklad@test.kz      — Склад
-- =====================================================================

-- Вспомогательная функция: создать пользователя для входа по email/паролю.
-- Нужна только для тестовых данных, после использования удаляется.
create function pg_temp.create_test_user(
  p_id uuid, p_email text, p_name text, p_roles public.app_role[]
) returns void
language plpgsql
as $$
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated',
    p_email, extensions.crypt('test1234', extensions.gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', p_name),
    now(), now(),
    '', '', '', ''
  );

  insert into auth.identities (
    provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values (
    p_id::text, p_id,
    jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true),
    'email', now(), now(), now()
  );

  -- Профиль создаётся автоматически триггером, здесь только выдаём роли.
  insert into public.user_roles (user_id, role)
  select p_id, unnest(p_roles);
end;
$$;

select pg_temp.create_test_user('00000000-0000-0000-0000-000000000001', 'director@test.kz', 'Директор Серик Абаев',     array['director', 'technologist']::public.app_role[]);
select pg_temp.create_test_user('00000000-0000-0000-0000-000000000002', 'sales1@test.kz',   'Айгерим Нурланова',        array['sales']::public.app_role[]);
select pg_temp.create_test_user('00000000-0000-0000-0000-000000000003', 'sales2@test.kz',   'Ерлан Жумабеков',          array['sales']::public.app_role[]);
select pg_temp.create_test_user('00000000-0000-0000-0000-000000000004', 'zakup@test.kz',    'Динара Касымова',          array['purchasing']::public.app_role[]);
select pg_temp.create_test_user('00000000-0000-0000-0000-000000000005', 'master@test.kz',   'Мастер Бауыржан Оспанов',  array['production']::public.app_role[]);
select pg_temp.create_test_user('00000000-0000-0000-0000-000000000006', 'sklad@test.kz',    'Кладовщик Нуржан Алиев',   array['warehouse']::public.app_role[]);

-- Тестовые данные не должны засорять журнал действий.
truncate public.audit_log;
