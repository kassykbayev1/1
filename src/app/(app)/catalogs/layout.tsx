// Раздел «Справочники»: общий заголовок и вкладки.
import { requireRole } from "@/lib/auth";
import { hasAny } from "@/lib/roles";
import { PageHeader } from "@/components/ui";
import { Tabs } from "@/components/tabs";

export default async function CatalogsLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("director", "technologist", "purchasing", "warehouse");

  const tabs = [
    { href: "/catalogs/materials", label: "Материалы" },
    { href: "/catalogs/work-centers", label: "Участки" },
    { href: "/catalogs/holidays", label: "Праздники" },
  ];
  // Поставщиков технолог не видит (так же решает и база).
  if (hasAny(user.roles, ["director", "purchasing", "warehouse"])) {
    tabs.push({ href: "/catalogs/suppliers", label: "Поставщики" });
  }

  return (
    <>
      <PageHeader title="Справочники" />
      <Tabs items={tabs} />
      {children}
    </>
  );
}
