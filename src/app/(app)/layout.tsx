// Общий каркас для всех страниц после входа.
// Папка (app) в скобках не попадает в адрес страницы — это просто группа.
import { AppShell } from "@/components/app-shell";
import { getCurrentUser } from "@/lib/auth";
import { NAV_ITEMS, ROLE_LABELS, canSee } from "@/lib/roles";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const items = NAV_ITEMS.filter((item) => canSee(item, user.roles));
  const roleNames = user.roles.map((r) => ROLE_LABELS[r]).join(", ") || "нет ролей";

  return (
    <AppShell items={items} userName={user.fullName || user.email} roleNames={roleNames}>
      {children}
    </AppShell>
  );
}
