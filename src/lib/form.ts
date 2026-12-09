// Помощники для серверных действий с формами: прочитать поле, перевести ошибку базы на русский.
import type { PostgrestError } from "@supabase/supabase-js";

export type FormState = { error: string | null; success: string | null };
export const initialFormState: FormState = { error: null, success: null };

export const ok = (success: string): FormState => ({ error: null, success });
export const fail = (error: string): FormState => ({ error, success: null });

/** Текст из формы; пустая строка → null */
export function str(fd: FormData, key: string): string | null {
  const v = String(fd.get(key) ?? "").trim();
  return v === "" ? null : v;
}

/** Число из формы (понимает и запятую: «1,5»); пусто → null; не число → NaN */
export function num(fd: FormData, key: string): number | null {
  const v = String(fd.get(key) ?? "").trim().replace(/\s/g, "").replace(",", ".");
  if (v === "") return null;
  return Number(v);
}

/** Галочка из формы */
export function bool(fd: FormData, key: string): boolean {
  return fd.get(key) === "on";
}

/** Ошибка базы → понятное сообщение */
export function dbError(error: PostgrestError): FormState {
  if (error.code === "23505") return fail("Запись с таким названием уже есть");
  if (error.code === "42501") return fail("Недостаточно прав для этого действия");
  if (error.code === "23514") return fail("Проверьте значения: одно из полей заполнено неверно");
  if (error.code === "23503") return fail("Запись связана с другими данными и не может быть изменена так");
  return fail(`Ошибка базы данных: ${error.message}`);
}
