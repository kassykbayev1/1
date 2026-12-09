-- =====================================================================
-- Миграция 2. Справочники.
--
--   materials      — материалы (фанера, шурупы, лак...)
--   work_centers   — участки/станки: рабочие часы и рабочие дни
--   holidays       — общий календарь праздников (выходные для всех участков)
--   suppliers      — поставщики
--   clients        — клиенты (у каждого клиента есть «свой» продажник)
--
-- Права (RLS):
--   Материалы и участки видят все — без них мастер не поймёт задание.
--   Поставщиков видят директор, закупки, склад.
--   Клиентов видит директор; продажник — только своих.
-- =====================================================================

-- Общая функция: при каждом изменении записи ставит updated_at = сейчас.
create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Материалы
-- ---------------------------------------------------------------------
create table public.materials (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  unit         text not null,                    -- единица: лист, шт, кг, л, м, м² ...
  is_discrete  boolean not null default false,   -- штучный? (тогда потребность округляем вверх)
  min_stock    numeric(14, 3) not null default 0 check (min_stock >= 0), -- минимальный остаток
  category     text,                             -- группа: «Листовые», «Крепёж», «ЛКМ»...
  comment      text,
  is_active    boolean not null default true,    -- false = больше не используем (не удаляем из-за истории)
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint materials_name_unique unique (name)
);
comment on table public.materials is 'Справочник материалов';

-- ---------------------------------------------------------------------
-- Участки / станки
-- ---------------------------------------------------------------------
create table public.work_centers (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  hours_per_day  numeric(4, 2) not null default 8 check (hours_per_day > 0 and hours_per_day <= 24),
  shift_start    time not null default '09:00',   -- начало смены (для расчёта дат)
  -- Рабочие дни недели: 1 = понедельник ... 7 = воскресенье
  work_days      smallint[] not null default '{1,2,3,4,5}',
  comment        text,
  is_active      boolean not null default true,
  sort_order     integer not null default 0,      -- порядок в списках
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint work_centers_name_unique unique (name),
  constraint work_centers_days_valid check (work_days <@ '{1,2,3,4,5,6,7}'::smallint[] and cardinality(work_days) > 0)
);
comment on table public.work_centers is 'Участки и станки цеха';

-- ---------------------------------------------------------------------
-- Праздники (общие выходные)
-- ---------------------------------------------------------------------
create table public.holidays (
  day   date primary key,
  name  text not null
);
comment on table public.holidays is 'Праздничные и перенесённые выходные дни (для всех участков)';

-- ---------------------------------------------------------------------
-- Поставщики
-- ---------------------------------------------------------------------
create table public.suppliers (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  bin             text,            -- БИН/ИИН
  contact_person  text,
  phone           text,
  email           text,
  address         text,
  comment         text,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
comment on table public.suppliers is 'Поставщики материалов';

-- ---------------------------------------------------------------------
-- Клиенты
-- ---------------------------------------------------------------------
create table public.clients (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  contact_person  text,
  phone           text,
  email           text,
  address         text,
  comment         text,
  -- Продажник, который ведёт клиента. По умолчанию — тот, кто создал.
  owner_id        uuid not null default auth.uid() references public.profiles (id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
comment on table public.clients is 'Клиенты (продажник видит только своих)';
create index clients_owner_idx on public.clients (owner_id);

-- updated_at и журнал действий для всех справочников
do $$
declare t text;
begin
  foreach t in array array['materials', 'work_centers', 'suppliers', 'clients'] loop
    execute format('create trigger set_updated_at before update on public.%I
                    for each row execute function public.set_updated_at()', t);
  end loop;
  foreach t in array array['materials', 'work_centers', 'holidays', 'suppliers', 'clients'] loop
    execute format('create trigger audit after insert or update or delete on public.%I
                    for each row execute function public.audit_row()', t);
  end loop;
end;
$$;

-- =====================================================================
-- Правила доступа
-- =====================================================================
alter table public.materials    enable row level security;
alter table public.work_centers enable row level security;
alter table public.holidays     enable row level security;
alter table public.suppliers    enable row level security;
alter table public.clients      enable row level security;

-- Материалы: видят все, ведут директор/технолог/закупки/склад.
create policy "Материалы: видят все" on public.materials
  for select to authenticated using (true);
create policy "Материалы: добавляют" on public.materials
  for insert to authenticated
  with check (public.has_any_role('{director,technologist,purchasing,warehouse}'));
create policy "Материалы: меняют" on public.materials
  for update to authenticated
  using (public.has_any_role('{director,technologist,purchasing,warehouse}'))
  with check (public.has_any_role('{director,technologist,purchasing,warehouse}'));
-- Удалять материалы нельзя никому (история склада) — только «сделать неактивным».

-- Участки: видят все, ведут директор и технолог.
create policy "Участки: видят все" on public.work_centers
  for select to authenticated using (true);
create policy "Участки: добавляют" on public.work_centers
  for insert to authenticated with check (public.has_any_role('{director,technologist}'));
create policy "Участки: меняют" on public.work_centers
  for update to authenticated
  using (public.has_any_role('{director,technologist}'))
  with check (public.has_any_role('{director,technologist}'));

-- Праздники: видят все, ведёт директор.
create policy "Праздники: видят все" on public.holidays
  for select to authenticated using (true);
create policy "Праздники: директор добавляет" on public.holidays
  for insert to authenticated with check (public.has_role('director'));
create policy "Праздники: директор удаляет" on public.holidays
  for delete to authenticated using (public.has_role('director'));

-- Поставщики: видят директор, закупки, склад; ведут директор и закупки.
create policy "Поставщики: видят" on public.suppliers
  for select to authenticated using (public.has_any_role('{director,purchasing,warehouse}'));
create policy "Поставщики: добавляют" on public.suppliers
  for insert to authenticated with check (public.has_any_role('{director,purchasing}'));
create policy "Поставщики: меняют" on public.suppliers
  for update to authenticated
  using (public.has_any_role('{director,purchasing}'))
  with check (public.has_any_role('{director,purchasing}'));

-- Клиенты: директор — всех; продажник — только своих.
create policy "Клиенты: видят" on public.clients
  for select to authenticated
  using (public.has_role('director') or (public.has_role('sales') and owner_id = (select auth.uid())));
-- Продажник может создать клиента только на себя; директор — на кого угодно.
create policy "Клиенты: добавляют" on public.clients
  for insert to authenticated
  with check (public.has_role('director') or (public.has_role('sales') and owner_id = (select auth.uid())));
create policy "Клиенты: меняют" on public.clients
  for update to authenticated
  using (public.has_role('director') or (public.has_role('sales') and owner_id = (select auth.uid())))
  with check (public.has_role('director') or (public.has_role('sales') and owner_id = (select auth.uid())));
