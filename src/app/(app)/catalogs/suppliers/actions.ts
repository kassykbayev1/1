"use server";
// Сохранение поставщика.
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CAN_EDIT } from "@/lib/roles";
import { bool, dbError, fail, ok, str, type FormState } from "@/lib/form";

export async function saveSupplier(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireRole(...CAN_EDIT.suppliers);

  const id = str(fd, "id");
  const name = str(fd, "name");
  const bin = str(fd, "bin");
  if (!name) return fail("Укажите название");
  if (bin && !/^\d{12}$/.test(bin)) return fail("БИН/ИИН — 12 цифр");

  const row = {
    name,
    bin,
    contact_person: str(fd, "contact_person"),
    phone: str(fd, "phone"),
    email: str(fd, "email"),
    address: str(fd, "address"),
    comment: str(fd, "comment"),
    is_active: id ? bool(fd, "is_active") : true,
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("suppliers").update(row).eq("id", id)
    : await supabase.from("suppliers").insert(row);
  if (error) return dbError(error);

  revalidatePath("/catalogs/suppliers");
  return ok(id ? "Сохранено" : `Поставщик «${name}» добавлен`);
}
