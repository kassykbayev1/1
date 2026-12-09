-- =====================================================================
-- Миграция 1. Сотрудники, роли и журнал действий.
--
-- Что здесь:
--   1. Справочник ролей (app_role).
--   2. profiles — карточка сотрудника (ФИО, телефон, активен ли).
--   3. user_roles — какие роли у сотрудника (может быть несколько).
--   4. Функции has_role() / has_any_role() — ими пользуются все правила RLS.
--   5. audit_log — журнал «кто, когда, что изменил» + универсальный триггер.
--
-- RLS (Row Level Security) — это правила прямо в базе данных:
-- даже если кто-то обойдёт интерфейс, база сама не отдаст чужие данные.
-- =====================================================================

-- 1. Роли -----------------------------------------------------------------
create type public.app_role as enum (
  'director',      -- Директор
  'sales',         -- Продажи
  'purchasing',    -- Закупки
  'production',    -- Производство (мастер)
  'warehouse',     -- Склад
  'technologist'   -- Технолог
);

-- 2. Профиль сотрудника ----------------------------------------------------
-- id совпадает с id пользователя в системе входа (auth.users).
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  email       text,                 -- копия email из системы входа, для списков
  phone       text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
comment on table public.profiles is 'Сотрудники цеха';

-- 3. Роли сотрудника --------------------------------------------------------
create table public.user_roles (
  user_id  uuid not null references public.profiles (id) on delete cascade,
  role     public.app_role not null,
  primary key (user_id, role)
);
comment on table public.user_roles is 'Роли сотрудников (у одного человека может быть несколько)';

-- Когда в системе входа появляется новый пользователь —
-- автоматически создаём ему профиль. ФИО берём из метаданных, если передали.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.email), new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. Проверка ролей ---------------------------------------------------------
-- security definer: функция читает user_roles в обход RLS,
-- иначе правила RLS на user_roles зациклились бы сами на себя.
-- Неактивный (уволенный) сотрудник не имеет никаких ролей.
create function public.has_role(r public.app_role)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = (select auth.uid())
      and ur.role = r
      and p.is_active
  );
$$;

create function public.has_any_role(rs public.app_role[])
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = (select auth.uid())
      and ur.role = any (rs)
      and p.is_active
  );
$$;

-- Правила доступа к сотрудникам и ролям -------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

-- Список сотрудников видят все вошедшие (нужно, чтобы выбрать исполнителя поручения).
create policy "Сотрудники: видят все вошедшие"
  on public.profiles for select
  to authenticated
  using (true);

-- Менять карточки сотрудников может только директор.
create policy "Сотрудники: директор меняет"
  on public.profiles for update
  to authenticated
  using (public.has_role('director'))
  with check (public.has_role('director'));

-- Свои роли видит каждый; все роли — директор.
create policy "Роли: свои или директор"
  on public.user_roles for select
  to authenticated
  using (user_id = (select auth.uid()) or public.has_role('director'));

create policy "Роли: директор выдаёт"
  on public.user_roles for insert
  to authenticated
  with check (public.has_role('director'));

create policy "Роли: директор забирает"
  on public.user_roles for delete
  to authenticated
  using (public.has_role('director'));

-- 5. Журнал действий --------------------------------------------------------
create table public.audit_log (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  user_id     uuid references public.profiles (id) on delete set null,
  table_name  text not null,          -- в какой таблице
  record_id   text,                   -- id записи
  action      text not null,          -- INSERT / UPDATE / DELETE
  old_data    jsonb,                  -- как было
  new_data    jsonb                   -- как стало
);
comment on table public.audit_log is 'Журнал действий: кто, когда и что изменил';
create index audit_log_created_at_idx on public.audit_log (created_at desc);
create index audit_log_table_record_idx on public.audit_log (table_name, record_id);

alter table public.audit_log enable row level security;

-- Журнал целиком видит только директор. Записывает в него только триггер,
-- поэтому правил на insert/update/delete для пользователей нет вообще.
create policy "Журнал: видит директор"
  on public.audit_log for select
  to authenticated
  using (public.has_role('director'));

-- Универсальный триггер: вешаем на любую таблицу, которую надо журналировать.
-- Пример: create trigger audit after insert or update or delete on public.orders
--         for each row execute function public.audit_row();
create function public.audit_row()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  rec jsonb;
begin
  rec := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;

  -- Если запись не изменилась по сути — не засоряем журнал.
  if tg_op = 'UPDATE' and to_jsonb(old) = to_jsonb(new) then
    return new;
  end if;

  insert into public.audit_log (user_id, table_name, record_id, action, old_data, new_data)
  values (
    auth.uid(),
    tg_table_name,
    coalesce(rec ->> 'id', rec ->> 'user_id', rec ->> 'day'),
    tg_op,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );

  return coalesce(new, old);
end;
$$;

-- Журналируем выдачу/снятие ролей и изменение карточек сотрудников.
create trigger audit after insert or update or delete on public.profiles
  for each row execute function public.audit_row();
create trigger audit after insert or update or delete on public.user_roles
  for each row execute function public.audit_row();
