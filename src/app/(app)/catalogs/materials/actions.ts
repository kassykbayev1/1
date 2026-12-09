"use server";
// Сохранение материала: без id — создаём новый, с id — меняем существующий.
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CAN_EDIT } from "@/lib/roles";
import { bool, dbError, fail, num, ok, str, type FormState } from "@/lib/form";

export async function saveMaterial(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireRole(...CAN_EDIT.materials);

  const id = str(fd, "id");
  const name = str(fd, "name");
  const unit = str(fd, "unit");
  const minStock = num(fd, "min_stock") ?? 0;

  if (!name) return fail("Укажите название");
  if (!unit) return fail("Укажите единицу измерения");
  if (Number.isNaN(minStock) || minStock < 0) return fail("Минимальный остаток — число не меньше 0");

  const row = {
    name,
    unit,
    is_discrete: bool(fd, "is_discrete"),
    min_stock: minStock,
    category: str(fd, "category"),
    comment: str(fd, "comment"),
    // Новый материал всегда активен; у существующего берём галочку из формы.
    is_active: id ? bool(fd, "is_active") : true,
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("materials").update(row).eq("id", id)
    : await supabase.from("materials").insert(row);
  if (error) return dbError(error);

  revalidatePath("/catalogs/materials");
  return ok(id ? "Сохранено" : `Материал «${name}» добавлен`);
}
