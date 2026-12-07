// Scoring for the Quick assessment's 11 answers.
//
// Server only: import it from Server Components and Server Actions, never from browser code.
// The end-to-end tests check that no band name reaches the browser bundle.
//
// It is not secret (the mapping could be recovered by enumerating result URLs); keeping it on
// the server keeps the client bundle small and the result page the single place it renders.
//
// Transcribed from the assessment model, which is kept privately. If they disagree, the model
// wins.

import type { Answer } from "./codec.ts";
import { DIMENSIONS } from "./questions.ts";

export type ScoreResult = {
	/** Sum of the 7 capability answers. 0-14. */
	rawCore: number;
	/** `rawCore * 10`, presented as an indicative 0-140 figure. */
	indicative: number;
	/** One of the five band names. */
	band: string;
	/** The band's narrative paragraph. */
	narrative: string;
	/** Names of every dimension — core or not — answered `"unsure"`, in DIMENSIONS order. */
	blindSpots: string[];
	unsureCount: number;
	confidence: "High" | "Moderate" | "Low" | "Indicative only";
};

/**
 * Core bands, evaluated top-down: the first threshold the indicative score meets wins.
 * The names match the model exactly; the end-to-end bundle check searches for them.
 */
const BANDS: ReadonlyArray<readonly [number, string]> = [
	[110, "Living systems"],
	[80, "Engineering-grade AI adoption"],
	[50, "Emerging discipline"],
	[25, "Aspiration exceeding execution"],
	[0, "Not ready"],
];

/**
 * One paragraph per band, written for a self-serve reader rather than a facilitated debrief,
 * so the band reads as recognition rather than a grade.
 */
const NARRATIVES: Record<string, string> = {
	"Living systems":
		"At a leadership level this reads as fully operationalised: AI is how engineering works, not a project it runs. Your job now is oversight — keep asking for the evidence that the autonomy is still earned.",
	"Engineering-grade AI adoption":
		"This reads as a mature, engineered practice. The questions to keep asking your leaders: is it the default everywhere, and can we still prove it pays?",
	"Emerging discipline":
		"The picture is promising but uneven — strong instincts, partial foundations. The leadership question is not 'how do we do more AI' but 'which foundation is weakest, and are we fixing it before we scale.'",
	"Aspiration exceeding execution":
		"Ambition is running ahead of the plumbing. Much of the AI use rests on trust rather than tested, measured foundations. The right next step is to treat the low-scoring basics as prerequisites, not a later phase.",
	"Not ready":
		"This is an early-stage picture, which is a fine place to start. The value here is direction: name the one foundation to build first rather than buying more tools.",
};

/** Band name to URL slug, for the share-image route. */
export const BAND_SLUGS: Record<string, string> = {
	"Living systems": "living-systems",
	"Engineering-grade AI adoption": "engineering-grade",
	"Emerging discipline": "emerging-discipline",
	"Aspiration exceeding execution": "aspiration-exceeding-execution",
	"Not ready": "not-ready",
};

/**
 * The ONLY place in the codebase where "Not sure" becomes zero.
 *
 * Deliberately not exported and never called from another module. The `"unsure"` answer
 * scores 0 but is a first-class answer: it drives the blind-spot list
 * and lowers the confidence indicator. A bug that collapses `"unsure"` into `No` produces
 * *arithmetically correct* output, so no score-based test can see it; only the blind spots
 * and the confidence indicator can. That is why `scoring.test.ts` asserts all three together.
 *
 * Never nullish-coalesce an answer into a zero, never numeric-coerce one with a falsy
 * fallback, never test one for falsiness, and never add one to a running total directly.
 * The `Answer` union makes all four a type error; keep it that way.
 */
function points(a: Answer): 0 | 1 | 2 {
	return a === "unsure" ? 0 : a;
}

function bandFor(indicative: number): string {
	for (const [min, name] of BANDS) {
		if (indicative >= min) return name;
	}
	// Unreachable: the last threshold is 0 and `indicative` is never negative.
	throw new Error(`No band for indicative score ${indicative}`);
}

/**
 * Confidence from the number of "Not sure" answers.
 *
 * The model requires only that each "Not sure" lowers confidence; these cut points are a
 * judgement call.
 */
function confidenceFor(unsureCount: number): ScoreResult["confidence"] {
	if (unsureCount === 0) return "High";
	if (unsureCount <= 2) return "Moderate";
	if (unsureCount <= 5) return "Low";
	return "Indicative only";
}

/** Band name to URL slug. Throws on an unknown band — an internal programming error. */
export function bandSlug(band: string): string {
	const slug = BAND_SLUGS[band];
	if (!slug) throw new Error(`Unknown band: ${band}`);
	return slug;
}

/**
 * Score a complete set of 11 answers, in canonical `DIMENSIONS` order.
 *
 * The cross-cutting bands for `sec`, `cost`, `flu` and `iface` are deliberately absent:
 * they are calibrated for the full assessment and cannot come from one answer each.
 *
 * Throws only on a wrong-length answer set — an internal programming error, not user input.
 * `submitAssessment` validates the form before calling this.
 */
export function score(answers: Answer[]): ScoreResult {
	if (answers.length !== DIMENSIONS.length) {
		throw new Error(`Expected ${DIMENSIONS.length} answers, got ${answers.length}`);
	}

	let rawCore = 0;
	const blindSpots: string[] = [];

	for (let i = 0; i < DIMENSIONS.length; i++) {
		const dimension = DIMENSIONS[i];
		const answer = answers[i];

		// The core score is selected by the `kind` field, never by index arithmetic or a
		// slice — so a future question-set change cannot silently shift which dimensions
		// are core.
		if (dimension.kind === "capability") {
			rawCore += points(answer);
		}

		// A blind spot is any dimension answered "Not sure", core or not.
		if (answer === "unsure") {
			blindSpots.push(dimension.name);
		}
	}

	const indicative = rawCore * 10;
	const band = bandFor(indicative);
	const unsureCount = blindSpots.length;

	return {
		rawCore,
		indicative,
		band,
		narrative: NARRATIVES[band],
		blindSpots,
		unsureCount,
		confidence: confidenceFor(unsureCount),
	};
}
