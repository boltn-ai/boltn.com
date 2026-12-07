"use server";

// The assessment's only Server Action: validate the eleven answers, encode them, redirect.
//
// It stores nothing. The answers live in the result URL and no personal data is collected.

import { redirect } from "next/navigation";
import { type Answer, encode } from "./_lib/codec.ts";
import { DIMENSIONS } from "./_lib/questions.ts";

export type SubmitState = { error: string | null };

const INCOMPLETE = "Answer all eleven before seeing the result.";

export async function submitAssessment(
	_prevState: SubmitState,
	formData: FormData,
): Promise<SubmitState> {
	const answers: Answer[] = [];

	// The trust boundary: every submitted value is untrusted. Iterate the fixed dimension
	// list rather than the submitted keys, so unknown fields are ignored, and accept only
	// the four allowed values.
	for (const dimension of DIMENSIONS) {
		const raw = formData.get(dimension.key)?.toString();

		// "Not sure" is a real answer, checked before any numeric branch: coerced to 0 it
		// would silently read as "No", which scores the same and so no score test would catch.
		if (raw === "unsure") {
			answers.push("unsure");
			continue;
		}

		if (raw === "0" || raw === "1" || raw === "2") {
			answers.push(Number(raw) as 0 | 1 | 2);
			continue;
		}

		// Anything else — a missing field, an empty string, "3", an injected value.
		return { error: INCOMPLETE };
	}

	// One answer per dimension is guaranteed here, so `encode` cannot throw.
	const code = encode(answers);

	// Keep this outside any try/catch: `redirect` works by throwing, and a catch would turn a
	// successful submission into an error. The target is always our own encoded value, never
	// a value from the request, so there is no open redirect. Without JavaScript, Next.js
	// answers the native form post with a 303, so the assessment works with scripting off.
	redirect(`/assessment/r/${code}`);
}
