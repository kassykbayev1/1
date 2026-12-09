# Цех — единая система управления цехом

Веб-приложение для мебельного/столярного цеха с ЧПУ: заказы → техкарты → склад → закупки → производство → отгрузка.

**Стек:** Next.js 16 + TypeScript + Tailwind CSS, Supabase (PostgreSQL, вход, файлы, RLS) локально в Docker.

---

## Первый запуск (один раз)

### 1. Установите программы

| Программа | Зачем | Где взять |
|---|---|---|
| **Docker Desktop** | запускает базу данных Supabase | https://www.docker.com/products/docker-desktop/ |
| **Node.js 22 LTS** | запускает сайт | https://nodejs.org/ (кнопка LTS) |
| **Git** | скачивает и сохраняет код | https://git-scm.com/downloads |
| **VS Code** (желательно) | редактор кода | https://code.visualstudio.com/ |

После установки **запустите Docker Desktop** и дождитесь, пока он напишет «Engine running».
На Windows Docker может попросить включить WSL 2 — соглашайтесь и перезагрузите компьютер.

Проверьте в терминале (на Windows — PowerShell):

```bash
node -v
```

```bash
docker -v
```

```bash
git -v
```

### 2. Скачайте проект и установите зависимости

```bash
git clone https://github.com/kassykbayev1/1.git ceh
```

```bash
cd ceh
```

```bash
npm install
```

### 3. Запустите базу данных

```bash
npm run db:start
```

Первый раз скачивается несколько гигабайт — это может занять 5–15 минут. Потом запуск — секунды.

### 4. Создайте файл настроек

```bash
npm run setup:env
```

### 5. Запустите сайт

```bash
npm run dev
```

Откройте в браузере: **http://localhost:3000**

---

## Каждый день

1. Запустить Docker Desktop.
2. `npm run db:start` — база.
3. `npm run dev` — сайт.
4. Закончили — `Ctrl + C` в терминале с сайтом и `npm run db:stop`.

### Забрать новую версию кода

```bash
git pull
```

```bash
npm install
```

```bash
npm run db:reset
```

> ⚠️ `db:reset` **стирает локальную базу** и создаёт её заново с тестовыми данными.
> Пока мы в разработке — это нормально и удобно.

---

## Тестовые пользователи

Пароль у всех: **test1234**

| Email | Роли |
|---|---|
| director@test.kz | Директор + Технолог |
| sales1@test.kz | Продажи (Айгерим) |
| sales2@test.kz | Продажи (Ерлан) |
| zakup@test.kz | Закупки |
| master@test.kz | Производство (мастер) |
| sklad@test.kz | Склад |

## Открыть с телефона

Телефон и компьютер должны быть в одной Wi-Fi сети.
Узнайте IP компьютера (Windows: `ipconfig`, macOS: Настройки → Wi-Fi → Подробнее), например `192.168.1.25`,
и откройте на телефоне `http://192.168.1.25:3000`.

## Полезные адреса

- **http://127.0.0.1:54323** — Supabase Studio: смотреть таблицы базы глазами.
- **http://127.0.0.1:54324** — почтовый ящик для тестовых писем.

## Команды

| Команда | Что делает |
|---|---|
| `npm run dev` | запустить сайт для разработки |
| `npm test` | автотесты расчётов |
| `npm run test:db` | автотесты прав доступа в базе (RLS) |
| `npm run db:start` / `db:stop` | запустить / остановить базу |
| `npm run db:reset` | пересоздать базу с тестовыми данными |
| `npm run db:types` | обновить типы TypeScript по базе |
| `npm run setup:env` | создать файл `.env.local` |

## Структура

```
supabase/migrations/   — SQL: таблицы, правила доступа (RLS), триггеры
supabase/seed.sql      — тестовые данные
supabase/tests/        — автотесты прав доступа
src/app/               — страницы
src/components/        — общие элементы интерфейса
src/lib/               — подключение к базе, роли, форматы (₸, даты)
```

## Если что-то не работает

- **«Cannot connect to the Docker daemon»** — не запущен Docker Desktop.
- **«port is already allocated»** — база уже запущена или порт занят. Выполните `npm run db:stop`, затем `npm run db:start`.
- **Страница входа пишет ошибку подключения** — выполните `npm run setup:env` и перезапустите `npm run dev`.
