import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Режим cacheComponents выключен намеренно: в системе цеха почти каждая
  // страница зависит от того, кто вошёл, и должна показывать свежие данные.
  // Без него проще и понятнее: страница всегда строится заново при открытии.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Разрешаем открывать dev-сервер с телефона в той же Wi-Fi сети.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
};

export default nextConfig;
