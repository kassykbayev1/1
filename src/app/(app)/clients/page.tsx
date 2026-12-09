// Клиенты. Продажник видит только своих (это решает база через RLS).
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";
import { Card, Field, Input, PageHeader, Select } from "@/components/ui";
import { EditableRow } from "@/components/editable-row";
import { SaveForm } from "@/components/save-form";
import { saveClient } from "./actions";

type Client = Database["public"]["Tables"]["clients"]["Row"];
type Person = { id: string; full_name: string };

function ClientFields({ c, salesPeople }: { c?: Client; salesPeople: Person[] | null }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Клиент (имя или организация)">
          <Input name="name" defaultValue={c?.name} required />
        </Field>
        <Field label="Контактное лицо">
          <Input name="contact_person" defaultValue={c?.contact_person ?? ""} />
        </Field>
        <Field label="Телефон">
          <Input name="phone" type="tel" defaultValue={c?.phone ?? ""} />
        </Field>
        <Field label="Email">
          <Input name="email" type="email" defaultValue={c?.email ?? ""} />
        </Field>
        <Field label="Адрес доставки">
          <Input name="address" defaultValue={c?.address ?? ""} />
        </Field>
        {/* Выбор продажника — только у директора */}
        {salesPeople && (
          <Field label="Ведёт продажник">
            <Select name="owner_id" defaultValue={c?.owner_id ?? salesPeople[0]?.id}>
              {salesPeople.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>
      <Field label="Комментарий">
        <Input name="comment" defaultValue={c?.comment ?? ""} />
      </Field>
    </>
  );
}

export default async function ClientsPage() {
  const user = await requireRole("director", "sales");
  const isDirector = user.roles.includes("director");
  const supabase = await createClient();

  const { data: clients } = await supabase
    .from("clients")
    .select("*, owner:profiles!clients_owner_id_fkey(full_name)")
    .order("name");

  // Директору нужен список продажников (и сам директор — он тоже может вести клиента).
  let salesPeople: Person[] | null = null;
  if (isDirector) {
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, user_roles!inner(role)")
      .eq("is_active", true)
      .in("user_roles.role", ["sales", "director"])
      .order("full_name");
    salesPeople = (data ?? []).map(({ id, full_name }) => ({ id, full_name }));
  }

  return (
    <>
      <PageHeader title={isDirector ? "Клиенты" : "Мои клиенты"} />
      <div className="space-y-6">
        <div className="space-y-2">
          {(clients ?? []).map((c) => (
            <EditableRow
              key={c.id}
              summary={
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-medium">{c.name}</span>
                  <span className="w-full text-sm text-neutral-500 sm:w-auto">
                    {[c.contact_person, c.phone].filter(Boolean).join(" · ")}
                  </span>
                  {isDirector && <span className="w-full text-xs text-neutral-500">Ведёт: {c.owner?.full_name}</span>}
                </div>
              }
            >
              <SaveForm action={saveClient} hidden={{ id: c.id }}>
                <ClientFields c={c} salesPeople={salesPeople} />
              </SaveForm>
            </EditableRow>
          ))}
          {clients?.length === 0 && <p className="text-sm text-neutral-500">Клиентов пока нет.</p>}
        </div>

        <Card>
          <h2 className="mb-4 text-lg font-semibold">Новый клиент</h2>
          <SaveForm action={saveClient} submitLabel="Добавить клиента">
            <ClientFields salesPeople={salesPeople} />
          </SaveForm>
        </Card>
      </div>
    </>
  );
}
