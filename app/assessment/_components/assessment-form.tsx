"use client";

// The ONLY client boundary on /assessment.
//
// It owns exactly two things: the answered count that drives the sticky indicator, and the
// pending/error state of the submission. It does NOT own the answers — the DOM does. Eleven
// controlled radio groups would mean eleven pieces of React state, a re-render of the whole
// page on every click, and a form that stops working when scripting is unavailable, in
// exchange for nothing this page needs.
//
// The eleven question cards arrive as `children` from the RSC page. That keeps `QuestionCard`
// a Server Component: its subtree is rendered on the server and passed through as an already
// -built React node, so nothing in it crosses this boundary.
//
// Never import the scoring module here: scoring happens on the server, and the end-to-end
// tests check no band name reaches the browser bundle.
//
// The form posts eleven radio values and nothing else: no personal data. Nothing is saved in
// the browser either, because draft answers in browser storage fall under PECR regulation 6
// whether or not they are a cookie.

import { useActionState, useState } from "react";
import { DIMENSIONS } from "../_lib/questions.ts";
import { type SubmitState, submitAssessment } from "../actions";
import { ProgressCounter } from "./progress-counter";

const initialState: SubmitState = { error: null };

const TOTAL = DIMENSIONS.length;

// Counted off the DOM rather than off React state. Radio groups only appear in the form data
// once one of their four inputs is checked, so a group with no value is simply absent.
// Iterating the fixed dimension list rather than the submitted entries means any field that is
// not one of the eleven — there are none today, and there must not be — cannot inflate the
// count. This is the same allow-list shape the Server Action uses at the trust boundary,
// though nothing here is trusted: the count is a display, not a gate.
function countAnswered(form: HTMLFormElement): number {
	const data = new FormData(form);
	let answered = 0;
	for (const dimension of DIMENSIONS) {
		if (data.get(dimension.key) !== null) {
			answered++;
		}
	}
	return answered;
}

export function AssessmentForm({ children }: { children: React.ReactNode }) {
	const [state, formAction, isPending] = useActionState(submitAssessment, initialState);
	const [answered, setAnswered] = useState(0);

	return (
		<>
			{state.error && (
				// Above the form, because the path that reaches it is a full page reload with
				// scripting off: with scripting on, the browser's required check blocks the submit.
				<div className="container mb-10">
					<div role="alert" aria-live="assertive" className="well border-error px-6 py-4">
						<p className="text-error">{state.error}</p>
					</div>
				</div>
			)}

			{/* Handing the dispatch function straight to the form's action attribute below is what
			    makes the scripting-disabled path work: React posts the form natively and the Server
			    Action's redirect answers with a 303. The change handler
			    is progressive decoration on top of that — when it does not run, the indicator simply
			    reads 00 and every question stays answerable and submittable. */}
			<form
				action={formAction}
				onChange={(event) => {
					setAnswered(countAnswered(event.currentTarget));
				}}
			>
				<ProgressCounter answered={answered} total={TOTAL} />

				<div className="container space-y-16 pt-12 pb-24 [&>button]:mt-20">
					{children}

					{/* The pending state is a label swap plus reduced opacity, and nothing else.
					    The theme keeps still, so there is no rotating glyph, no pulsing bar and no
					    skeleton here. */}
					<button type="submit" disabled={isPending} className="btn btn--primary w-full sm:w-auto">
						{isPending ? "Scoring…" : "See the result"}
					</button>
				</div>
			</form>
		</>
	);
}
