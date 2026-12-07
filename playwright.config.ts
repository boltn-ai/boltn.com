import { defineConfig, devices } from "@playwright/test";

// End-to-end tests against a production build (`pnpm build` first). They cover what the unit
// tests cannot: pages render, forms work with and without JavaScript, accessibility, and what
// the browser actually downloads.
const PORT = 3100;

export default defineConfig({
	testDir: "e2e",
	forbidOnly: Boolean(process.env.CI),
	retries: 0,
	reporter: process.env.CI ? "list" : "dot",
	use: { baseURL: `http://localhost:${PORT}` },
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command: `pnpm start --port ${PORT}`,
		url: `http://localhost:${PORT}`,
		reuseExistingServer: !process.env.CI,
		// No mail provider in tests: the contact form must fail safely without one.
		env: { RESEND_API_KEY: "" },
	},
});
