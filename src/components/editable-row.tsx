// Строка списка, которая раскрывается в форму редактирования по нажатию.
// Работает без JavaScript-состояния (тег <details>), удобно и на телефоне.
import type { ReactNode } from "react";

export function EditableRow({
  summary,
  children,
  muted = false,
}: {
  summary: ReactNode;
  children?: ReactNode; // форма редактирования; если нет прав — не передаём
  muted?: boolean; // неактивная запись — бледнее
}) {
  if (!children) {
    return (
      <div className={`rounded-xl border border-neutral-200 bg-white p-4 ${muted ? "opacity-60" : ""}`}>{summary}</div>
    );
  }
  return (
    <details className={`group rounded-xl border border-neutral-200 bg-white ${muted ? "opacity-60 open:opacity-100" : ""}`}>
      <summary className="flex cursor-pointer list-none items-start gap-3 p-4">
        <div className="min-w-0 flex-1">{summary}</div>
        <span className="shrink-0 text-sm text-brand-700 group-open:hidden">Изменить</span>
        <span className="hidden shrink-0 text-sm text-neutral-500 group-open:inline">Свернуть</span>
      </summary>
      <div className="border-t border-neutral-200 p-4">{children}</div>
    </details>
  );
}
