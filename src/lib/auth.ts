// Кто сейчас вошёл в систему и какие у него роли.
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/roles";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  roles: Role[];
};

// cache() — в рамках одного открытия страницы запрос к базе выполнится один раз,
// сколько бы компонентов ни спрашивали текущего пользователя.
export const getCurrentUser = cache(async (): Promise<CurrentUser> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");

  const userId = claims.sub;
  const [{ data: profile }, { data: roles }] = await Promise.all([
    supabase.from("profiles").select("full_name, is_active").eq("id", userId).single(),
    supabase.from("user_roles").select("role").eq("user_id", userId),
  ]);

  return {
    id: userId,
    email: String(claims.email ?? ""),
    fullName: profile?.full_name ?? "",
    // Уволенный сотрудник ролей не имеет (так же считает и база в has_role).
    roles: profile?.is_active ? (roles ?? []).map((r) => r.role) : [],
  };
});

/** Пускает на страницу, только если у пользователя есть хотя бы одна из ролей. */
export async function requireRole(...allowed: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user.roles.some((r) => allowed.includes(r))) redirect("/?denied=1");
  return user;
}
