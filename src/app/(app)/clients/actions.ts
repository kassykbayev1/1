"use server";
// Сохранение клиента.
// Продажник: клиент всегда записывается на него самого.
// Директор: может выбрать (или сменить) продажника.
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CAN_EDIT } from "@/lib/roles";
import { dbError, fail, ok, str, type FormState } from "@/lib/form";

export async function saveClient(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireRole(...CAN_EDIT.clients);
  const isDirector = user.roles.includes("director");

  const id = str(fd, "id");
  const name = str(fd, "name");
  if (!name) return fail("Укажите имя или название клиента");

  // Продажника меняет только директор. Продажнику — всегда он сам
  // (база всё равно не даст записать клиента на другого).
  const ownerId = isDirector ? (str(fd, "owner_id") ?? user.id) : user.id;

  const row = {
    name,
    contact_person: str(fd, "contact_person"),
    phone: str(fd, "phone"),
    email: str(fd, "email"),
    address: str(fd, "address"),
    comment: str(fd, "comment"),
    owner_id: ownerId,
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("clients").update(row).eq("id", id)
    : await supabase.from("clients").insert(row);
  if (error) return dbError(error);

  revalidatePath("/clients");
  return ok(id ? "Сохранено" : `Клиент «${name}» добавлен`);
}
