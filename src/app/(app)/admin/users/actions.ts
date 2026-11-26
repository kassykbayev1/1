"use server";
// Действия директора с сотрудниками: создать, изменить роли и данные, сменить пароль.
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ALL_ROLES, type Role } from "@/lib/roles";

export type FormState = { error: string | null; success: string | null };

function readRoles(formData: FormData): Role[] {
  return formData.getAll("roles").map(String).filter((r): r is Role => ALL_ROLES.includes(r as Role));
}

export async function createEmployee(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("director");

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const password = String(formData.get("password") ?? "");
  const roles = readRoles(formData);

  if (!email || !fullName) return { error: "Заполните ФИО и email", success: null };
  if (password.length < 8) return { error: "Пароль — минимум 8 символов", success: null };
  if (roles.length === 0) return { error: "Выберите хотя бы одну роль", success: null };

  // Учётную запись для входа может создать только «админ-подключение» с секретным ключом.
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) {
    const taken = error?.message.toLowerCase().includes("already");
    return { error: taken ? "Сотрудник с таким email уже есть" : `Ошибка: ${error?.message}`, success: null };
  }

  // Роли и телефон записываем от имени директора — так это попадёт в журнал действий
  // и пройдёт через правила RLS.
  const supabase = await createClient();
  const { error: rolesError } = await supabase
    .from("user_roles")
    .insert(roles.map((role) => ({ user_id: data.user.id, role })));
  if (rolesError) return { error: `Сотрудник создан, но роли не сохранились: ${rolesError.message}`, success: null };

  if (phone) await supabase.from("profiles").update({ phone }).eq("id", data.user.id);

  revalidatePath("/admin/users");
  return { error: null, success: `Сотрудник ${fullName} создан` };
}

export async function updateEmployee(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireRole("director");

  const id = String(formData.get("id"));
  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const isActive = formData.get("is_active") === "on";
  const roles = readRoles(formData);

  if (!fullName) return { error: "ФИО не может быть пустым", success: null };

  // Защита от случайности: директор не может сам себя заблокировать.
  if (id === me.id && (!isActive || !roles.includes("director"))) {
    return { error: "Нельзя снять с себя роль директора или заблокировать себя", success: null };
  }

  const supabase = await createClient();

  const { error } = await supabase.from("profiles").update({ full_name: fullName, phone, is_active: isActive }).eq("id", id);
  if (error) return { error: error.message, success: null };

  // Сравниваем роли «было / стало» и меняем только разницу.
  const { data: current } = await supabase.from("user_roles").select("role").eq("user_id", id);
  const had = (current ?? []).map((r) => r.role);
  const toAdd = roles.filter((r) => !had.includes(r));
  const toRemove = had.filter((r) => !roles.includes(r));

  if (toAdd.length) {
    const { error: e } = await supabase.from("user_roles").insert(toAdd.map((role) => ({ user_id: id, role })));
    if (e) return { error: e.message, success: null };
  }
  if (toRemove.length) {
    const { error: e } = await supabase.from("user_roles").delete().eq("user_id", id).in("role", toRemove);
    if (e) return { error: e.message, success: null };
  }

  revalidatePath("/admin/users");
  return { error: null, success: "Сохранено" };
}

export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("director");
  const id = String(formData.get("id"));
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) return { error: "Пароль — минимум 8 символов", success: null };

  const { error } = await createAdminClient().auth.admin.updateUserById(id, { password });
  if (error) return { error: error.message, success: null };
  return { error: null, success: "Пароль изменён" };
}
