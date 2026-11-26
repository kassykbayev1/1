"use client";
// Каркас страниц: меню слева на компьютере, выдвижное меню на телефоне.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { NavItem } from "@/lib/roles";
import { logout } from "@/app/login/actions";

type Props = {
  items: NavItem[];
  userName: string;
  roleNames: string;
  children: ReactNode;
};

export function AppShell({ items, userName, roleNames, children }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const nav = (
    <nav className="flex flex-col gap-1">
      {items.map((item) =>
        item.ready ? (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={`rounded-lg px-3 py-2 text-sm font-medium ${
              isActive(item.href) ? "bg-brand-50 text-brand-700" : "text-neutral-700 hover:bg-neutral-100"
            }`}
          >
            {item.label}
          </Link>
        ) : (
          <span key={item.href} className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-neutral-400">
            {item.label}
            <span className="text-xs">скоро</span>
          </span>
        ),
      )}
    </nav>
  );

  const userBlock = (
    <div className="border-t border-neutral-200 pt-3">
      <p className="truncate text-sm font-medium">{userName}</p>
      <p className="truncate text-xs text-neutral-500">{roleNames}</p>
      <form action={logout} className="mt-2">
        <button className="text-sm text-neutral-600 underline-offset-2 hover:underline">Выйти</button>
      </form>
    </div>
  );

  return (
    <div className="min-h-dvh lg:flex">
      {/* Верхняя панель на телефоне */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 lg:hidden">
        <span className="font-semibold">Цех</span>
        <button
          onClick={() => setOpen(true)}
          className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm"
          aria-label="Открыть меню"
        >
          Меню
        </button>
      </header>

      {/* Выдвижное меню на телефоне */}
      {open && (
        <div className="fixed inset-0 z-30 lg:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <aside className="absolute top-0 left-0 flex h-full w-72 max-w-[85vw] flex-col gap-4 bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Цех</span>
              <button onClick={() => setOpen(false)} className="text-sm text-neutral-600">
                Закрыть
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{nav}</div>
            {userBlock}
          </aside>
        </div>
      )}

      {/* Боковое меню на компьютере */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-4 border-r border-neutral-200 bg-white p-4 lg:flex">
        <span className="px-3 text-lg font-semibold">Цех</span>
        <div className="flex-1 overflow-y-auto">{nav}</div>
        {userBlock}
      </aside>

      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
