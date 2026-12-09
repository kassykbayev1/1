// Общий календарь праздников и перенесённых выходных.
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CAN_EDIT, hasAny } from "@/lib/roles";
import { formatDate, todayIso } from "@/lib/format";
import { Card, Field, Input } from "@/components/ui";
import { SaveForm } from "@/components/save-form";
import { addHoliday, deleteHoliday } from "./actions";

const weekdayFmt = new Intl.DateTimeFormat("ru-RU", { weekday: "short", timeZone: "Asia/Almaty" });

export default async function HolidaysPage() {
  const user = await getCurrentUser();
  const canEdit = hasAny(user.roles, CAN_EDIT.holidays);

  // Показываем с начала текущего года.
  const yearStart = `${todayIso().slice(0, 4)}-01-01`;
  const supabase = await createClient();
  const { data: holidays } = await supabase.from("holidays").select("*").gte("day", yearStart).order("day");

  return (
    <div className="space-y-6">
      <p className="text-sm text-neutral-600">
        В эти дни не работает ни один участок. Курбан айт и переносы выходных по постановлению правительства
        добавляйте вручную.
      </p>

      <Card className="p-0 sm:p-0">
        <ul className="divide-y divide-neutral-100">
          {(holidays ?? []).map((h) => (
            <li key={h.day} className="flex items-center gap-3 px-4 py-2.5">
              <span className="w-24 shrink-0 text-sm font-medium tabular-nums">{formatDate(h.day)}</span>
              <span className="w-8 shrink-0 text-xs text-neutral-500">
                {weekdayFmt.format(new Date(`${h.day}T12:00:00+05:00`))}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm">{h.name}</span>
              {canEdit && (
                <form action={deleteHoliday}>
                  <input type="hidden" name="day" value={h.day} />
                  <button className="text-sm text-red-600 hover:underline">Удалить</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {canEdit && (
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Добавить выходной</h2>
          <SaveForm action={addHoliday} submitLabel="Добавить">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Дата">
                <Input name="day" type="date" required />
              </Field>
              <Field label="Название">
                <Input name="name" placeholder="Курбан айт" required />
              </Field>
            </div>
          </SaveForm>
        </Card>
      )}
    </div>
  );
}
