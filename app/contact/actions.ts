"use server";

import { Resend } from "resend";
import { buildEmail, validate } from "./_lib/message.ts";

export interface ContactFormState {
	success: boolean;
	error: string | null;
}

const SEND_FAILED = "Something went wrong sending your message. Try again or email me directly.";

export async function submitContact(
	_prevState: ContactFormState,
	formData: FormData,
): Promise<ContactFormState> {
	const result = validate(formData);

	// A bot gets the same answer as a person, so it learns nothing from the response.
	if (result.kind === "spam") {
		return { success: true, error: null };
	}
	if (result.kind === "invalid") {
		return { success: false, error: result.error };
	}

	const apiKey = process.env.RESEND_API_KEY;
	if (!apiKey) {
		// Never log the submission itself: it is personal data.
		console.error("[contact] RESEND_API_KEY is not set; the message was not sent.");
		return { success: false, error: SEND_FAILED };
	}

	const email = buildEmail(result.input);
	try {
		await new Resend(apiKey).emails.send({
			from: "boltn Contact Form <contact@boltn.com>",
			to: process.env.CONTACT_EMAIL || "steve@boltn.com",
			replyTo: result.input.email,
			...email,
		});
		return { success: true, error: null };
	} catch (err) {
		console.error("[contact] Resend error:", err);
		return { success: false, error: SEND_FAILED };
	}
}
