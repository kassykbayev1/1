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
  { href: "/clients", label: "Клиенты", roles: ["director", "sales"], ready: true },
  { href: "/catalogs", label: "Справочники", roles: ["director", "technologist", "purchasing", "warehouse"], ready: true },
  { href: "/admin/users", label: "Сотрудники", roles: ["director"], ready: true },
];

export function canSee(item: NavItem, roles: Role[]): boolean {
  return item.roles === "all" || item.roles.some((r) => roles.includes(r));
}

/** Пересекаются ли роли пользователя со списком разрешённых */
export function hasAny(userRoles: Role[], allowed: Role[]): boolean {
  return userRoles.some((r) => allowed.includes(r));
}

// Кто может ВЕСТИ справочники (совпадает с правилами RLS в базе).
export const CAN_EDIT = {
  materials: ["director", "technologist", "purchasing", "warehouse"] as Role[],
  workCenters: ["director", "technologist"] as Role[],
  holidays: ["director"] as Role[],
  suppliers: ["director", "purchasing"] as Role[],
  clients: ["director", "sales"] as Role[],
};
