// Роли и меню. Здесь — только то, что ПОКАЗЫВАТЬ в интерфейсе.
// Настоящая защита данных — правила RLS в базе (папка supabase/migrations).
import type { Database } from "@/lib/database.types";

export type Role = Database["public"]["Enums"]["app_role"];

export const ROLE_LABELS: Record<Role, string> = {
  director: "Директор",
  sales: "Продажи",
  purchasing: "Закупки",
  production: "Производство",
  warehouse: "Склад",
  technologist: "Технолог",
};

export const ALL_ROLES = Object.keys(ROLE_LABELS) as Role[];

export type NavItem = {
  href: string;
  label: string;
  roles: Role[] | "all"; // кому показывать пункт меню
  ready: boolean; // false — модуль ещё не сделан, пункт неактивен с пометкой «скоро»
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Главная", roles: "all", ready: true },
  { href: "/orders", label: "Заказы", roles: ["director", "sales"], ready: false },
  { href: "/tech-cards", label: "Техкарты", roles: ["director", "technologist"], ready: false },
  { href: "/warehouse", label: "Склад", roles: ["director", "warehouse", "purchasing"], ready: false },
  { href: "/purchases", label: "Закупки", roles: ["director", "purchasing", "warehouse"], ready: false },
  { href: "/production", label: "Производство", roles: ["director", "production", "technologist"], ready: false },
  { href: "/tasks", label: "Поручения", roles: "all", ready: false },
  { href: "/catalogs", label: "Справочники", roles: ["director", "technologist", "purchasing", "warehouse"], ready: false },
  { href: "/admin/users", label: "Сотрудники", roles: ["director"], ready: true },
];

export function canSee(item: NavItem, roles: Role[]): boolean {
  return item.roles === "all" || item.roles.some((r) => roles.includes(r));
}
