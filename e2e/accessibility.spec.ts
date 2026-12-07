import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
	"/",
	"/about",
	"/thinking",
	"/assessment",
	"/assessment/r/1ppppppppppp6", // all eleven answered "Partly"
	"/contact",
	"/legal/privacy",
	"/legal/cookies",
];

for (const path of PAGES) {
	test(`${path} has no WCAG 2.2 A or AA violations`, async ({ page }) => {
		await page.goto(path);
		const { violations } = await new AxeBuilder({ page })
			.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
			.analyze();
		expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
	});
}
