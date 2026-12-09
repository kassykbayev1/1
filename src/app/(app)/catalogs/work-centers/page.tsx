// Справочник участков и станков: рабочие часы и рабочие дни.
// По этим данным на шаге 7 будет считаться прогнозная дата готовности.
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CAN_EDIT, hasAny } from "@/lib/roles";
import { formatNumber } from "@/lib/format";
import type { Database } from "@/lib/database.types";
import { Badge, Card, Field, Input } from "@/components/ui";
import { EditableRow } from "@/components/editable-row";
import { SaveForm } from "@/components/save-form";
import { saveWorkCenter } from "./actions";

type WorkCenter = Database["public"]["Tables"]["work_centers"]["Row"];

const WEEKDAYS = [
  { n: 1, short: "Пн" },
  { n: 2, short: "Вт" },
  { n: 3, short: "Ср" },
  { n: 4, short: "Чт" },
  { n: 5, short: "Пт" },
  { n: 6, short: "Сб" },
  { n: 7, short: "Вс" },
];

function daysText(days: number[]) {
  return WEEKDAYS.filter((d) => days.includes(d.n))
    .map((d) => d.short)
    .join(", ");
}

function WorkCenterFields({ w }: { w?: WorkCenter }) {
  const days = w?.work_days ?? [1, 2, 3, 4, 5];
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Название">
          <Input name="name" defaultValue={w?.name} required />
        </Field>
        <Field label="Порядок в списке" hint="Меньше — выше">
          <Input name="sort_order" inputMode="numeric" defaultValue={String(w?.sort_order ?? 100)} />
        </Field>
        <Field label="Рабочих часов в день">
          <Input name="hours_per_day" inputMode="decimal" defaultValue={String(w?.hours_per_day ?? 8)} required />
        </Field>
        <Field label="Начало смены">
          <Input name="shift_start" type="time" defaultValue={(w?.shift_start ?? "09:00").slice(0, 5)} required />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-1 text-sm font-medium text-neutral-700">Рабочие дни</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {WEEKDAYS.map((d) => (
            <label key={d.n} className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" name="work_days" value={d.n} defaultChecked={days.includes(d.n)} className="size-4" />
              {d.short}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Комментарий">
        <Input name="comment" defaultValue={w?.comment ?? ""} />
      </Field>
      {w && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_active" defaultChecked={w.is_active} className="size-4" />
          Работает (снимите, если участок закрыт)
        </label>
      )}
    </>
  );
}

export default async function WorkCentersPage() {
  const user = await getCurrentUser();
  const canEdit = hasAny(user.roles, CAN_EDIT.workCenters);

  const supabase = await createClient();
  const { data: centers } = await supabase
    .from("work_centers")
    .select("*")
    .order("is_active", { ascending: false })
    .order("sort_order")
    .order("name");

  return (
    <div className="space-y-6">
      <p className="text-sm text-neutral-600">
        Праздники из вкладки «Праздники» — выходные для всех участков сразу.
      </p>
      <div className="space-y-2">
        {(centers ?? []).map((w) => (
          <EditableRow
            key={w.id}
            muted={!w.is_active}
            summary={
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-medium">{w.name}</span>
                {!w.is_active && <Badge tone="red">не работает</Badge>}
                <span className="w-full text-sm text-neutral-500 sm:w-auto">
                  {formatNumber(w.hours_per_day)} ч/день с {w.shift_start.slice(0, 5)} · {daysText(w.work_days)}
                </span>
              </div>
            }
          >
            {canEdit && (
              <SaveForm action={saveWorkCenter} hidden={{ id: w.id }}>
                <WorkCenterFields w={w} />
              </SaveForm>
            )}
          </EditableRow>
        ))}
      </div>

      {canEdit && (
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Новый участок</h2>
          <SaveForm action={saveWorkCenter} submitLabel="Добавить участок">
            <WorkCenterFields />
          </SaveForm>
        </Card>
      )}
    </div>
  );
}
