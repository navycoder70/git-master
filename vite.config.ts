import { defineConfig } from "vitest/config";
export default defineConfig({
  base: "/git-master/",
  build: { chunkSizeWarningLimit: 2200 },
  test: {
    setupFiles: ["tests/setup.ts"],
    include: ["tests/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/core/*.ts"],
      reporter: ["text", "json-summary"],
    },
  },
});
