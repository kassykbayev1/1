// Главная страница. Позже здесь будет экран директора (шаг 10).
import { getCurrentUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/roles";
import { formatDate, todayIso } from "@/lib/format";
import { Badge, Card, PageHeader } from "@/components/ui";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await getCurrentUser();
  const { denied } = await searchParams;

  return (
    <>
      <PageHeader title={`Здравствуйте, ${user.fullName || user.email}`} />

      {denied && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          У вас нет доступа к этому разделу.
        </p>
      )}

      <Card>
        <p className="text-sm text-neutral-500">Сегодня {formatDate(todayIso())}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm">Ваши роли:</span>
          {user.roles.length === 0 && <Badge tone="red">нет ролей — обратитесь к директору</Badge>}
          {user.roles.map((r) => (
            <Badge key={r} tone="green">
              {ROLE_LABELS[r]}
            </Badge>
          ))}
        </div>
        <p className="mt-4 text-sm text-neutral-600">
          Система в разработке. Разделы с пометкой «скоро» появятся на следующих шагах.
        </p>
      </Card>
    </>
  );
}
