// Раздел «Сотрудники» — только для директора.
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ROLE_LABELS } from "@/lib/roles";
import { Badge, Card, PageHeader } from "@/components/ui";
import { CreateEmployeeForm, EditEmployeeForm } from "./forms";

export default async function UsersPage() {
  await requireRole("director");
  const supabase = await createClient();

  const { data: employees } = await supabase
    .from("profiles")
    .select("id, full_name, email, phone, is_active, user_roles(role)")
    .order("full_name");

  return (
    <>
      <PageHeader title="Сотрудники" />

      <div className="space-y-3">
        {(employees ?? []).map((e) => {
          const roles = e.user_roles.map((r) => r.role);
          return (
            <details key={e.id} className="group rounded-xl border border-neutral-200 bg-white">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 p-4">
                <span className="font-medium">{e.full_name}</span>
                <span className="text-sm text-neutral-500">{e.email}</span>
                <span className="flex flex-wrap gap-1">
                  {!e.is_active && <Badge tone="red">заблокирован</Badge>}
                  {roles.map((r) => (
                    <Badge key={r} tone="green">
                      {ROLE_LABELS[r]}
                    </Badge>
                  ))}
                </span>
                <span className="ml-auto text-sm text-brand-700 group-open:hidden">Изменить</span>
              </summary>
              <div className="border-t border-neutral-200 p-4">
                <EditEmployeeForm employee={{ ...e, roles }} />
              </div>
            </details>
          );
        })}
      </div>

      <Card className="mt-8">
        <h2 className="mb-4 text-lg font-semibold">Новый сотрудник</h2>
        <CreateEmployeeForm />
      </Card>
    </>
  );
}
