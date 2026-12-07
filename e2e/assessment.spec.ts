import { expect, type Page, test } from "@playwright/test";
import { BAND_SLUGS } from "../app/assessment/_lib/scoring.ts";

async function answerAllPartly(page: Page) {
	const options = page.getByText("Partly", { exact: true });
	await expect(options).toHaveCount(11);
	for (const option of await options.all()) await option.click();
}

test.describe("with JavaScript", () => {
	test("eleven answers lead to a permanent result link", async ({ page }) => {
		await page.goto("/assessment");
		await answerAllPartly(page);
		await expect(page.getByRole("status")).toContainText("11");
		await page.getByRole("button", { name: "See the result" }).click();

		await expect(page).toHaveURL(/\/assessment\/r\/1p{11}[0-9a-z]$/);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText("Emerging discipline");
	});

	test("no band name reaches the browser before a result exists", async ({ page }) => {
		const scripts: string[] = [];
		page.on("response", async (response) => {
			if (response.request().resourceType() === "script") scripts.push(await response.text());
		});
		await page.goto("/assessment");
		await answerAllPartly(page);
		await page.waitForLoadState("networkidle");

		for (const band of Object.keys(BAND_SLUGS)) {
			expect(scripts.some((source) => source.includes(band)), band).toBe(false);
		}
	});
});

test.describe("without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	test("the form still submits and redirects to the result", async ({ page }) => {
		await page.goto("/assessment");
		await answerAllPartly(page);
		await page.getByRole("button", { name: "See the result" }).click();

		await expect(page).toHaveURL(/\/assessment\/r\/1p{11}[0-9a-z]$/);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText("Emerging discipline");
	});
});

test("a tampered result link is a real 404", async ({ page }) => {
	const response = await page.goto("/assessment/r/1ppppppppppp7");
	expect(response?.status()).toBe(404);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("That link is not valid");
});
