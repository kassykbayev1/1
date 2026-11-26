"use client";
// Формы раздела «Сотрудники».
import { useActionState } from "react";
import { createEmployee, resetPassword, updateEmployee, type FormState } from "./actions";
import { Button, Field, FormMessage, Input } from "@/components/ui";
import { ALL_ROLES, ROLE_LABELS, type Role } from "@/lib/roles";

const initial: FormState = { error: null, success: null };

function RoleCheckboxes({ selected = [] }: { selected?: Role[] }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-neutral-700">Роли</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {ALL_ROLES.map((role) => (
          <label key={role} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="roles" value={role} defaultChecked={selected.includes(role)} className="size-4" />
            {ROLE_LABELS[role]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function CreateEmployeeForm() {
  const [state, action, pending] = useActionState(createEmployee, initial);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="ФИО">
          <Input name="full_name" required />
        </Field>
        <Field label="Телефон">
          <Input name="phone" type="tel" placeholder="+7 7__ ___ __ __" />
        </Field>
        <Field label="Email (логин)">
          <Input name="email" type="email" required />
        </Field>
        <Field label="Пароль" hint="Минимум 8 символов. Сообщите сотруднику лично.">
          <Input name="password" type="text" minLength={8} required />
        </Field>
      </div>
      <RoleCheckboxes />
      <FormMessage error={state.error} success={state.success} />
      <Button type="submit" disabled={pending}>
        {pending ? "Создаём…" : "Создать сотрудника"}
      </Button>
    </form>
  );
}

type Employee = { id: string; full_name: string; phone: string | null; is_active: boolean; roles: Role[] };

export function EditEmployeeForm({ employee }: { employee: Employee }) {
  const [state, action, pending] = useActionState(updateEmployee, initial);
  const [pwState, pwAction, pwPending] = useActionState(resetPassword, initial);

  return (
    <div className="space-y-5">
      <form action={action} className="space-y-4">
        <input type="hidden" name="id" value={employee.id} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="ФИО">
            <Input name="full_name" defaultValue={employee.full_name} required />
          </Field>
          <Field label="Телефон">
            <Input name="phone" type="tel" defaultValue={employee.phone ?? ""} />
          </Field>
        </div>
        <RoleCheckboxes selected={employee.roles} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_active" defaultChecked={employee.is_active} className="size-4" />
          Активен (снимите галочку, если сотрудник уволен — он потеряет доступ)
        </label>
        <FormMessage error={state.error} success={state.success} />
        <Button type="submit" disabled={pending}>
          {pending ? "Сохраняем…" : "Сохранить"}
        </Button>
      </form>

      <form action={pwAction} className="flex flex-wrap items-end gap-2 border-t border-neutral-200 pt-4">
        <input type="hidden" name="id" value={employee.id} />
        <div className="w-full sm:w-64">
          <Field label="Новый пароль">
            <Input name="password" type="text" minLength={8} required />
          </Field>
        </div>
        <Button type="submit" variant="secondary" disabled={pwPending}>
          Сменить пароль
        </Button>
        <div className="w-full">
          <FormMessage error={pwState.error} success={pwState.success} />
        </div>
      </form>
    </div>
  );
}
