import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildEmail, escapeHtml, HONEYPOT_FIELD, validate } from "./message.ts";

function form(fields: Record<string, string>): FormData {
	const data = new FormData();
	for (const [key, value] of Object.entries(fields)) data.set(key, value);
	return data;
}

const valid = { name: "Ada", email: "ada@example.com", message: "Hello" };

describe("validate", () => {
	it("accepts a complete submission", () => {
		assert.deepEqual(validate(form(valid)), { kind: "ok", input: valid });
	});

	it("treats a filled honeypot as spam, before any other check", () => {
		assert.deepEqual(validate(form({ [HONEYPOT_FIELD]: "https://spam.example" })), {
			kind: "spam",
		});
	});

	it("requires every field", () => {
		const result = validate(form({ ...valid, message: "   " }));
		assert.equal(result.kind, "invalid");
	});

	it("rejects a malformed email address", () => {
		assert.equal(validate(form({ ...valid, email: "not-an-address" })).kind, "invalid");
	});

	it("rejects an oversized message", () => {
		assert.equal(validate(form({ ...valid, message: "x".repeat(5001) })).kind, "invalid");
	});

	it("collapses line breaks in the name, which becomes the email subject", () => {
		const result = validate(form({ ...valid, name: "Ada\r\nBcc: victim@example.com" }));
		assert.equal(result.kind, "ok");
		if (result.kind === "ok") assert.equal(result.input.name, "Ada Bcc: victim@example.com");
	});
});

describe("buildEmail", () => {
	it("escapes markup in every field of the HTML body", () => {
		const { html } = buildEmail({
			name: "<b>Ada</b>",
			email: "ada@example.com",
			message: '<a href="https://evil.example">Click</a>',
		});
		assert.ok(!html.includes("<b>Ada</b>"));
		assert.ok(!html.includes('<a href="https://evil.example">'));
		assert.ok(html.includes("&lt;a href=&quot;https://evil.example&quot;&gt;"));
	});

	it("keeps the message's line breaks", () => {
		assert.ok(buildEmail({ ...valid, message: "one\ntwo" }).html.includes("one<br />two"));
	});

	it("sends a plain-text body alongside the HTML", () => {
		assert.ok(buildEmail(valid).text.includes("Hello"));
	});
});

describe("escapeHtml", () => {
	it("escapes the five significant characters", () => {
		assert.equal(escapeHtml(`&<>"'`), "&amp;&lt;&gt;&quot;&#39;");
	});
});
