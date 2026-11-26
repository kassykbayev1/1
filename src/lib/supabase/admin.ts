// Подключение с СЕКРЕТНЫМ ключом: обходит все правила RLS.
// Используем только там, где без него нельзя (создание учётной записи сотрудника),
// и только после проверки, что действие выполняет директор.
import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

export function createAdminClient() {
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
