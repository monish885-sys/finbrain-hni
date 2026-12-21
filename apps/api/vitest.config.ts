import path from "node:path";
import { defineConfig } from "vitest/config";

const testDb = `file:${path.resolve(__dirname, "prisma/test.db")}`;

export default defineConfig({
  test: {
    globals: true,
    include: ["src/**/*.test.ts", "test/**/*.test.ts"],
    fileParallelism: false,
    env: {
      DESK_SCHEDULER_ENABLED: "false",
      VITEST: "true",
      DATABASE_URL: testDb,
    },
  },
});
