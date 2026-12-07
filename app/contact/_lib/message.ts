// Validates a contact submission and builds the email it sends. Pure, so it is unit tested.
//
// Every value is visitor input. The HTML body escapes it, because an unescaped message would let
// anyone put markup or links into an email that arrives looking as if this site wrote it.

export const MAX_LENGTHS = { name: 200, email: 254, message: 5000 } as const;

// A field only a bot fills in: hidden from people and screen readers, see contact-form.tsx.
export const HONEYPOT_FIELD = "website";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ContactInput = { name: string; email: string; message: string };

export type Validation =
	| { kind: "ok"; input: ContactInput }
	| { kind: "spam" }
	| { kind: "invalid"; error: string };

export function validate(formData: FormData): Validation {
	if (formData.get(HONEYPOT_FIELD)?.toString()) {
		return { kind: "spam" };
	}

	// Line breaks in the name would otherwise reach the email subject.
	const name = formData.get("name")?.toString().replace(/\s+/g, " ").trim() ?? "";
	const email = formData.get("email")?.toString().trim() ?? "";
	const message = formData.get("message")?.toString().trim() ?? "";

	if (!name || !email || !message) {
		return { kind: "invalid", error: "All fields are required." };
	}
	if (!EMAIL_PATTERN.test(email) || email.length > MAX_LENGTHS.email) {
		return { kind: "invalid", error: "Please enter a valid email address." };
	}
	if (name.length > MAX_LENGTHS.name || message.length > MAX_LENGTHS.message) {
		return { kind: "invalid", error: "That message is too long. Please shorten it." };
	}

	return { kind: "ok", input: { name, email, message } };
}

const ENTITIES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;",
};

export function escapeHtml(value: string): string {
	return value.replace(/[&<>"']/g, (char) => ENTITIES[char]);
}

export function buildEmail({ name, email, message }: ContactInput) {
	return {
		subject: `New contact from ${name}`,
		text: `Name: ${name}\nEmail: ${email}\n\n${message}\n`,
		html: [
			"<h2>New contact form submission</h2>",
			`<p><strong>Name:</strong> ${escapeHtml(name)}</p>`,
			`<p><strong>Email:</strong> ${escapeHtml(email)}</p>`,
			"<p><strong>Message:</strong></p>",
			`<p>${escapeHtml(message).replace(/\n/g, "<br />")}</p>`,
		].join("\n"),
	};
}
