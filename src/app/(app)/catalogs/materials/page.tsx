// Справочник материалов.
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CAN_EDIT, hasAny } from "@/lib/roles";
import { formatNumber } from "@/lib/format";
import type { Database } from "@/lib/database.types";
import { Badge, Card, Field, Input, Select } from "@/components/ui";
import { EditableRow } from "@/components/editable-row";
import { SaveForm } from "@/components/save-form";
import { saveMaterial } from "./actions";

type Material = Database["public"]["Tables"]["materials"]["Row"];

// Список единиц для выбора. Нужна другая — добавьте сюда.
const UNITS = ["лист", "шт", "компл", "кг", "г", "л", "м", "м²", "м³", "упак"];

function MaterialFields({ m }: { m?: Material }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Название">
          <Input name="name" defaultValue={m?.name} required />
        </Field>
        <Field label="Группа" hint="Например: Листовые, Крепёж, ЛКМ">
          <Input name="category" defaultValue={m?.category ?? ""} />
        </Field>
        <Field label="Единица измерения">
          <Select name="unit" defaultValue={m?.unit ?? "шт"}>
            {UNITS.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </Select>
        </Field>
        <Field label="Минимальный остаток" hint="Ниже этого — предупреждение «пора закупать»">
          <Input name="min_stock" inputMode="decimal" defaultValue={m ? String(m.min_stock) : "0"} />
        </Field>
      </div>
      <Field label="Комментарий">
        <Input name="comment" defaultValue={m?.comment ?? ""} />
      </Field>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="is_discrete" defaultChecked={m?.is_discrete ?? true} className="mt-0.5 size-4" />
        <span>
          Штучный материал — потребность округляется вверх до целого
          <span className="block text-xs text-neutral-500">Листы, шурупы, коробки — да. Лак, клей в кг — нет.</span>
        </span>
      </label>
      {m && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_active" defaultChecked={m.is_active} className="size-4" />
          Используется (снимите, если материал больше не закупаем)
        </label>
      )}
    </>
  );
}

export default async function MaterialsPage() {
  const user = await getCurrentUser();
  const canEdit = hasAny(user.roles, CAN_EDIT.materials);

  const supabase = await createClient();
  const { data: materials } = await supabase
    .from("materials")
    .select("*")
    .order("is_active", { ascending: false })
    .order("category")
    .order("name");

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {(materials ?? []).map((m) => (
          <EditableRow
            key={m.id}
            muted={!m.is_active}
            summary={
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-medium">{m.name}</span>
                {m.category && <Badge>{m.category}</Badge>}
                {!m.is_active && <Badge tone="red">не используется</Badge>}
                <span className="w-full text-sm text-neutral-500 sm:w-auto">
                  ед.: {m.unit}
                  {m.is_discrete ? " (штучный)" : ""} · мин. остаток: {formatNumber(m.min_stock)}
                </span>
              </div>
            }
          >
            {canEdit && (
              <SaveForm action={saveMaterial} hidden={{ id: m.id }}>
                <MaterialFields m={m} />
              </SaveForm>
            )}
          </EditableRow>
        ))}
        {materials?.length === 0 && <p className="text-sm text-neutral-500">Материалов пока нет.</p>}
      </div>

      {canEdit && (
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Новый материал</h2>
          <SaveForm action={saveMaterial} submitLabel="Добавить материал">
            <MaterialFields />
          </SaveForm>
        </Card>
      )}
    </div>
  );
}
