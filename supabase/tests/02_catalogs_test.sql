-- Автотест прав доступа к справочникам. Запуск: npm run test:db
begin;
select plan(14);

create function pg_temp.login_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

set local role authenticated;

-- ---------- Продажник Айгерим (id ...02): у неё 2 клиента ----------
select pg_temp.login_as('00000000-0000-0000-0000-000000000002');
select is((select count(*)::int from public.clients), 2, 'Продажник видит только своих клиентов');
select is((select count(*)::int from public.clients where owner_id <> '00000000-0000-0000-0000-000000000002'), 0,
  'Среди видимых нет чужих клиентов');
select is((select count(*)::int from public.suppliers), 0, 'Продажник не видит поставщиков');
select ok((select count(*) from public.materials) > 0, 'Продажник видит материалы (нужно для заказа)');
select throws_ok(
  $$ insert into public.clients (name, owner_id) values ('Чужой', '00000000-0000-0000-0000-000000000003') $$,
  '42501', null, 'Продажник не может записать клиента на коллегу'
);
select lives_ok(
  $$ insert into public.clients (name) values ('Мой новый клиент') $$,
  'Продажник создаёт клиента — он записывается на него самого'
);
select is_empty(
  $$ update public.clients set name = 'взлом' where id = '40000000-0000-0000-0000-000000000003' returning id $$,
  'Продажник не может менять чужого клиента'
);
select throws_ok(
  $$ insert into public.materials (name, unit) values ('Левый материал', 'шт') $$,
  '42501', null, 'Продажник не может добавлять материалы'
);

-- ---------- Мастер ----------
select pg_temp.login_as('00000000-0000-0000-0000-000000000005');
select is((select count(*)::int from public.clients), 0, 'Мастер не видит клиентов в справочнике');
select is_empty(
  $$ update public.work_centers set hours_per_day = 24 returning id $$,
  'Мастер не может менять рабочие часы участков'
);

-- ---------- Кладовщик ----------
select pg_temp.login_as('00000000-0000-0000-0000-000000000006');
select ok((select count(*) from public.suppliers) > 0, 'Склад видит поставщиков');
select throws_ok(
  $$ insert into public.suppliers (name) values ('Новый') $$,
  '42501', null, 'Склад не может добавлять поставщиков'
);

-- ---------- Директор ----------
select pg_temp.login_as('00000000-0000-0000-0000-000000000001');
select ok((select count(*) from public.clients) >= 4, 'Директор видит всех клиентов');
select lives_ok(
  $$ insert into public.holidays (day, name) values ('2026-05-27', 'Курбан айт') $$,
  'Директор добавляет праздник'
);

select * from finish();
rollback;
