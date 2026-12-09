"use client";
// Универсальная форма «заполнил → нажал Сохранить → увидел результат».
// Поля передаются внутрь как children, серверное действие — через action.
import { useActionState, type ReactNode } from "react";
import { Button, FormMessage } from "@/components/ui";
import type { FormState } from "@/lib/form";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  children: ReactNode;
  submitLabel?: string;
  hidden?: Record<string, string>; // скрытые поля, например id записи
};

export function SaveForm({ action, children, submitLabel = "Сохранить", hidden }: Props) {
  const [state, formAction, pending] = useActionState(action, { error: null, success: null });

  return (
    <form action={formAction} className="space-y-4">
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      <FormMessage error={state.error} success={state.success} />
      <Button type="submit" disabled={pending}>
        {pending ? "Сохраняем…" : submitLabel}
      </Button>
    </form>
  );
}
