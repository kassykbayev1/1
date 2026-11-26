-- Автотест прав доступа (RLS) на уровне базы данных.
-- Запуск: npm run test:db
-- Каждый тест выполняется «от имени» конкретного сотрудника в обход интерфейса.
begin;
select plan(7);

-- Хелпер: войти как сотрудник с данным id
create function pg_temp.login_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

set local role authenticated;

-- ---------- Продажник Айгерим ----------
select pg_temp.login_as('00000000-0000-0000-0000-000000000002');

select is((select count(*)::int from public.user_roles), 1, 'Продажник видит только свою роль');
select is((select count(*)::int from public.audit_log), 0, 'Продажник не видит журнал действий');
select throws_ok(
  $$ insert into public.user_roles values ('00000000-0000-0000-0000-000000000002', 'director') $$,
  '42501', null, 'Продажник не может выдать себе роль директора'
);
select is_empty(
  $$ update public.profiles set full_name = 'взлом' where id = '00000000-0000-0000-0000-000000000001' returning id $$,
  'Продажник не может менять чужие карточки'
);
select ok(not public.has_role('director'), 'has_role: продажник не директор');

-- ---------- Директор ----------
select pg_temp.login_as('00000000-0000-0000-0000-000000000001');

select ok((select count(*) from public.user_roles) >= 7, 'Директор видит роли всех сотрудников');
select ok(public.has_role('technologist'), 'Директор совмещает роль технолога');

select * from finish();
rollback;
