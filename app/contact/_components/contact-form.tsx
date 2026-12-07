"use client";

// The only client code on /contact: the form's pending, success and error states. The page
// around it is a Server Component. With scripting off the form still posts natively.

import { useActionState } from "react";
import { HONEYPOT_FIELD, MAX_LENGTHS } from "../_lib/message.ts";
import { type ContactFormState, submitContact } from "../actions";

const initialState: ContactFormState = { success: false, error: null };

export function ContactForm() {
	const [state, formAction, isPending] = useActionState(submitContact, initialState);

	if (state.success) {
		return (
			<div role="status" className="well px-6 py-8">
				<p className="font-display text-2xl text-ink">Message sent.</p>
				<p className="mt-3 text-ink-2">Thanks for reaching out. You will hear back soon.</p>
			</div>
		);
	}

	return (
		<form action={formAction} className="space-y-8">
			{state.error && (
				<div role="alert" className="well border-error px-6 py-4">
					<p className="text-error">{state.error}</p>
				</div>
			)}

			<div>
				<label htmlFor="name" className="block font-medium text-ink">
					Name
				</label>
				<input
					id="name"
					name="name"
					type="text"
					autoComplete="name"
					required
					maxLength={MAX_LENGTHS.name}
					className="field"
					placeholder="Your name"
				/>
			</div>

			<div>
				<label htmlFor="email" className="block font-medium text-ink">
					Email
				</label>
				<input
					id="email"
					name="email"
					type="email"
					autoComplete="email"
					inputMode="email"
					required
					maxLength={MAX_LENGTHS.email}
					className="field"
					placeholder="you@company.com"
				/>
			</div>

			<div>
				<label htmlFor="message" className="block font-medium text-ink">
					Message
				</label>
				<textarea
					id="message"
					name="message"
					required
					rows={6}
					maxLength={MAX_LENGTHS.message}
					className="field resize-y"
					placeholder="What are you working on?"
				/>
			</div>

			{/* Spam trap: hidden from sight and from assistive technology, skipped by the tab order,
			    so only a bot fills it in. */}
			<div aria-hidden="true" className="sr-only">
				<label htmlFor={HONEYPOT_FIELD}>Leave this empty</label>
				<input
					id={HONEYPOT_FIELD}
					name={HONEYPOT_FIELD}
					type="text"
					tabIndex={-1}
					autoComplete="off"
				/>
			</div>

			<button type="submit" disabled={isPending} className="btn btn--primary">
				{isPending ? "Sending…" : "Send message"}
			</button>
		</form>
	);
}
