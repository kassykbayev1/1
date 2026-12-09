// Справочник поставщиков. Видят: директор, закупки, склад. Ведут: директор, закупки.
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CAN_EDIT, hasAny } from "@/lib/roles";
import type { Database } from "@/lib/database.types";
import { Badge, Card, Field, Input } from "@/components/ui";
import { EditableRow } from "@/components/editable-row";
import { SaveForm } from "@/components/save-form";
import { saveSupplier } from "./actions";

type Supplier = Database["public"]["Tables"]["suppliers"]["Row"];

function SupplierFields({ s }: { s?: Supplier }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Название">
          <Input name="name" defaultValue={s?.name} required />
        </Field>
        <Field label="БИН / ИИН">
          <Input name="bin" inputMode="numeric" maxLength={12} defaultValue={s?.bin ?? ""} />
        </Field>
        <Field label="Контактное лицо">
          <Input name="contact_person" defaultValue={s?.contact_person ?? ""} />
        </Field>
        <Field label="Телефон">
          <Input name="phone" type="tel" defaultValue={s?.phone ?? ""} />
        </Field>
        <Field label="Email">
          <Input name="email" type="email" defaultValue={s?.email ?? ""} />
        </Field>
        <Field label="Адрес">
          <Input name="address" defaultValue={s?.address ?? ""} />
        </Field>
      </div>
      <Field label="Комментарий">
        <Input name="comment" defaultValue={s?.comment ?? ""} />
      </Field>
      {s && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_active" defaultChecked={s.is_active} className="size-4" />
          Работаем с поставщиком
        </label>
      )}
    </>
  );
}

export default async function SuppliersPage() {
  const user = await requireRole("director", "purchasing", "warehouse");
  const canEdit = hasAny(user.roles, CAN_EDIT.suppliers);

  const supabase = await createClient();
  const { data: suppliers } = await supabase
    .from("suppliers")
    .select("*")
    .order("is_active", { ascending: false })
    .order("name");

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {(suppliers ?? []).map((s) => (
          <EditableRow
            key={s.id}
            muted={!s.is_active}
            summary={
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-medium">{s.name}</span>
                {!s.is_active && <Badge tone="red">не работаем</Badge>}
                <span className="w-full text-sm text-neutral-500 sm:w-auto">
                  {[s.contact_person, s.phone, s.bin && `БИН ${s.bin}`].filter(Boolean).join(" · ")}
                </span>
              </div>
            }
          >
            {canEdit && (
              <SaveForm action={saveSupplier} hidden={{ id: s.id }}>
                <SupplierFields s={s} />
              </SaveForm>
            )}
          </EditableRow>
        ))}
        {suppliers?.length === 0 && <p className="text-sm text-neutral-500">Поставщиков пока нет.</p>}
      </div>

      {canEdit && (
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Новый поставщик</h2>
          <SaveForm action={saveSupplier} submitLabel="Добавить поставщика">
            <SupplierFields />
          </SaveForm>
        </Card>
      )}
    </div>
  );
}
