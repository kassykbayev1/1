"use client";
// Страница входа.
import { useActionState } from "react";
import { login, type LoginState } from "./actions";
import { Button, Card, Field, FormMessage, Input } from "@/components/ui";

const initial: LoginState = { error: null };

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, initial);

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <Card className="w-full max-w-sm">
        <h1 className="mb-1 text-xl font-semibold">Вход в систему цеха</h1>
        <p className="mb-5 text-sm text-neutral-500">Учётную запись выдаёт директор</p>
        <form action={action} className="space-y-4">
          <Field label="Email">
            <Input name="email" type="email" autoComplete="email" required />
          </Field>
          <Field label="Пароль">
            <Input name="password" type="password" autoComplete="current-password" required />
          </Field>
          <FormMessage error={state.error} />
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Входим…" : "Войти"}
          </Button>
        </form>
      </Card>
    </main>
  );
}
