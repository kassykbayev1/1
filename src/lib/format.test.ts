// Автотесты форматов. Запуск: npm test
import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatMinutes, formatMoney, todayIso } from "./format";

// Intl ставит «неразрывные» пробелы — для сравнения заменяем их на обычные.
const plain = (s: string) => s.replace(/[  ]/g, " ");

describe("форматы", () => {
  it("тенге", () => {
    expect(plain(formatMoney(1234567))).toBe("1 234 567 ₸");
    expect(plain(formatMoney(1500.5))).toBe("1 500,5 ₸");
    expect(formatMoney(null)).toBe("—");
  });

  it("дата ДД.ММ.ГГГГ", () => {
    expect(formatDate("2026-11-26")).toBe("26.11.2026");
    // 23:30 по UTC — это уже следующий день в Алматы (UTC+5)
    expect(formatDate("2026-11-26T23:30:00Z")).toBe("27.11.2026");
  });

  it("дата и время по Алматы", () => {
    expect(formatDateTime("2026-11-26T09:05:00Z")).toBe("26.11.2026 14:05");
  });

  it("минуты в часы", () => {
    expect(formatMinutes(400)).toBe("6 ч 40 мин"); // ЧПУ для 10 домиков
    expect(formatMinutes(600)).toBe("10 ч");
    expect(formatMinutes(45)).toBe("45 мин");
  });

  it("сегодня по Алматы", () => {
    expect(todayIso(new Date("2026-11-26T20:00:00Z"))).toBe("2026-11-27");
  });
});
