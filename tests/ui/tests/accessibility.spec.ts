import AxeBuilder from "@axe-core/playwright";
import { test, expect, Page } from "@playwright/test";
import { BASE_CONFIG } from "./config";

// WCAG 2.2 AA, plus two rules of axe's own that Lighthouse scores.
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const expectNoViolations = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .options({
      rules: {
        "heading-order": { enabled: true },
        "landmark-one-main": { enabled: true },
      },
    })
    .withTags(WCAG_TAGS)
    .analyze();
  expect(
    violations.map(
      ({ id, help, nodes }) =>
        `${id}: ${help} (${nodes.map((node) => node.target.join(" ")).join(", ")})`,
    ),
  ).toEqual([]);
};

// The API is faked, so every state can be shown without a running test.
const openWith = async (page: Page, status: string, filenames: string[]) => {
  await page.route("**/api/status", (route) =>
    route.fulfill({
      json: {
        status,
        maxLoadAgents: 50,
        data: filenames.map((filename) => ({
          filename,
          lastModified: "2026-01-01T12:00:00Z",
        })),
      },
    }),
  );
  await page.goto(BASE_CONFIG.BASE_URL);
  await expect(page.getByTestId("status-text")).toContainText(
    `Status: ${status}`,
  );
};

const openSettings = async (page: Page) => {
  await page.getByTestId("Settings").click();
  await expect(page.getByTestId("back-button")).toBeInViewport({ ratio: 1 });
};

test.describe("Accessibility", () => {
  test.use({ reducedMotion: "reduce" });

  for (const status of ["INIT", "IDLE", "RUNNING", "STOPPING"]) {
    test(`start page while ${status}`, async ({ page }) => {
      await openWith(page, status, ["test.js"]);
      await expectNoViolations(page);
    });
  }

  test("settings without files", async ({ page }) => {
    await openWith(page, "INIT", []);
    await openSettings(page);
    await expectNoViolations(page);
  });

  test("settings with an uploaded and a chosen file", async ({ page }) => {
    await openWith(page, "IDLE", ["test.js"]);
    await openSettings(page);
    await page.locator('ngx-dropzone input[type="file"]').setInputFiles({
      name: "data.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("a"),
    });
    await expect(page.getByTestId("upload-file")).toBeEnabled();
    await expectNoViolations(page);
  });

  test("settings with an open list", async ({ page }) => {
    await openWith(page, "IDLE", ["test.js"]);
    await openSettings(page);
    await page.getByRole("combobox").first().click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await expectNoViolations(page);
  });
});
