// Создаёт файл .env.local с адресом и ключами ЛОКАЛЬНОГО Supabase.
// Запуск: npm run env   (Supabase должен быть уже запущен: npm run db:start)
//
// Ключи локального Supabase не секретные — они одинаковые у всех разработчиков
// и работают только на вашем компьютере. Для боевого сервера будут другие.
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";

let raw;
try {
  raw = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
} catch {
  console.error("Не удалось получить настройки. Supabase запущен? Выполните: npm run db:start");
  process.exit(1);
}

// Разбираем строки вида KEY="value"
const env = Object.fromEntries(
  raw
    .split("\n")
    .map((line) => line.match(/^([A-Z_]+)="?(.*?)"?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);

const content = `# Сгенерировано командой "npm run env". Не коммитьте этот файл в Git.
NEXT_PUBLIC_SUPABASE_URL=${env.API_URL}
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${env.PUBLISHABLE_KEY}
# Секретный ключ — только для сервера (создание сотрудников). Никогда не показывайте его в браузере.
SUPABASE_SECRET_KEY=${env.SECRET_KEY}
`;

writeFileSync(".env.local", content);
console.log("Готово: файл .env.local создан.");
