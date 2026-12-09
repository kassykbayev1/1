"use server";
// Сохранение участка/станка.
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CAN_EDIT } from "@/lib/roles";
import { bool, dbError, fail, num, ok, str, type FormState } from "@/lib/form";

export async function saveWorkCenter(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireRole(...CAN_EDIT.workCenters);

  const id = str(fd, "id");
  const name = str(fd, "name");
  const hours = num(fd, "hours_per_day");
  const shiftStart = str(fd, "shift_start") ?? "09:00";
  const sortOrder = num(fd, "sort_order") ?? 0;
  // Отмеченные дни недели: 1 = пн ... 7 = вс
  const workDays = fd
    .getAll("work_days")
    .map(Number)
    .filter((d) => d >= 1 && d <= 7)
    .sort();

  if (!name) return fail("Укажите название участка");
  if (hours == null || Number.isNaN(hours) || hours <= 0 || hours > 24) return fail("Часы в день — от 0 до 24");
  if (workDays.length === 0) return fail("Отметьте хотя бы один рабочий день");
  if (!/^\d{2}:\d{2}$/.test(shiftStart)) return fail("Начало смены в формате ЧЧ:ММ");
  if (Number.isNaN(sortOrder)) return fail("Порядок — целое число");

  const row = {
    name,
    hours_per_day: hours,
    shift_start: shiftStart,
    work_days: workDays,
    sort_order: Math.round(sortOrder),
    comment: str(fd, "comment"),
    is_active: id ? bool(fd, "is_active") : true,
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("work_centers").update(row).eq("id", id)
    : await supabase.from("work_centers").insert(row);
  if (error) return dbError(error);

  revalidatePath("/catalogs/work-centers");
  return ok(id ? "Сохранено" : `Участок «${name}» добавлен`);
}
