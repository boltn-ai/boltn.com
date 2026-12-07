import { expect, type Page, test } from "@playwright/test";

async function fill(page: Page) {
	await page.getByLabel("Name").fill("Ada Lovelace");
	await page.getByLabel("Email").fill("ada@example.com");
	await page.getByLabel("Message").fill("Hello");
}

test("the spam trap is hidden from people and assistive technology", async ({ page }) => {
	await page.goto("/contact");
	// aria-hidden takes it out of the accessibility tree, so no role query can find it.
	await expect(page.getByRole("textbox", { name: "Leave this empty" })).toHaveCount(0);
	await expect(page.locator("#website")).toHaveAttribute("tabindex", "-1");
});

test("a filled spam trap gets the normal reply and sends nothing", async ({ page }) => {
	await page.goto("/contact");
	await fill(page);
	await page.locator("#website").fill("https://spam.example");
	await page.getByRole("button", { name: "Send message" }).click();
	await expect(page.getByRole("status")).toContainText("Message sent.");
});

test("with no mail provider, a real message reports a failure rather than pretending", async ({
	page,
}) => {
	await page.goto("/contact");
	await fill(page);
	await page.getByRole("button", { name: "Send message" }).click();
	await expect(page.getByRole("alert").filter({ hasText: "Something went wrong" })).toBeVisible();
});

test.describe("without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	test("the form posts natively and shows the result", async ({ page }) => {
		await page.goto("/contact");
		await fill(page);
		await page.getByRole("button", { name: "Send message" }).click();
		await expect(page.getByRole("alert").filter({ hasText: "Something went wrong" })).toBeVisible();
	});
});
