"use server";
// Добавление и удаление праздничных дней (только директор).
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dbError, fail, ok, str, type FormState } from "@/lib/form";

export async function addHoliday(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireRole("director");
  const day = str(fd, "day");
  const name = str(fd, "name");
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return fail("Укажите дату");
  if (!name) return fail("Укажите название праздника");

  const supabase = await createClient();
  const { error } = await supabase.from("holidays").insert({ day, name });
  if (error) return error.code === "23505" ? fail("Этот день уже отмечен выходным") : dbError(error);

  revalidatePath("/catalogs/holidays");
  return ok("Выходной добавлен");
}

export async function deleteHoliday(fd: FormData): Promise<void> {
  await requireRole("director");
  const day = str(fd, "day");
  if (!day) return;
  const supabase = await createClient();
  await supabase.from("holidays").delete().eq("day", day);
  revalidatePath("/catalogs/holidays");
}
