import { defineConfig } from "vitest/config";

// The quality-gate workflow reads the Cobertura report from this path.
export default defineConfig({
    test: {
        coverage: {
            reportsDirectory: "coverage/thrash-buddy",
            reporter: ["html", "text-summary", "lcov", ["cobertura", { file: "coverage.xml" }]],
        },
    },
});
