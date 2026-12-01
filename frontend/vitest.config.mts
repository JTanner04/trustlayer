import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    css: { modules: { classNameStrategy: "non-scoped" } },
    coverage: {
      provider: "v8",
      include: ["app/lib/**", "app/components/**"],
      reporter: ["text", "html", "json-summary"],
      reportsDirectory: "coverage",
      // CI fails if coverage drops below these floors (measured 88% lines / 81% branches at Milestone 3).
      thresholds: { lines: 80, statements: 80, branches: 70, functions: 70 },
    },
  },
});
