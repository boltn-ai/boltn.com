// The /assessment/r/{code} result — a permanent page that is a pure function of its URL.
//
// No datastore and no expiry: the eleven answers travel in the path, and the band is derived
// on the server at render time. Nothing identifies who took the assessment.
//
// The path segment is untrusted. It goes only to the decoder in `_lib/codec.ts`, which returns
// null for anything malformed, and it is never rendered. Only decoded values and strings from
// fixed sets are displayed.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CtaButton } from "@/components/ui/cta-button";
import { Section } from "@/components/ui/section";
import { decode } from "../../_lib/codec.ts";
import { bandSlug, score } from "../../_lib/scoring.ts";

// One voice with /assessment: Spectral at body size in ink-2.
const PROSE_CLASS = "max-w-[65ch] text-ink-2";

// No block heading may outweigh the band name, which is the h1.
const HEADING_CLASS = "text-ink";

const BLOCK_CLASS = "doc-block mt-16 border-t border-rule pt-10";

/**
 * Present, and empty on purpose.
 *
 * The URL space is 4,194,304 codes, so there is nothing worth enumerating at build time. An
 * empty array means: prerender none, then render each path on its first visit and serve it
 * from the ISR cache afterwards. Deleting this function is NOT equivalent — the route would
 * become dynamic on every request, and every visit would re-run the decode and the render.
 *
 * Turning on `cacheComponents` would make an empty array a build error.
 */
export function generateStaticParams() {
	return [];
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ code: string }>;
}): Promise<Metadata> {
	const { code } = await params;
	const answers = decode(code);
	// No robots directive on this branch on purpose: the page this metadata belongs to sends
	// a 404, and a 404 is already excluded from the index by its status.
	if (!answers) return { title: "Result not found" };

	const result = score(answers);
	const title = `${result.band}: AI Maturity Assessment`;

	return {
		// absolute: skip the root layout's "%s | Steve Bolton" template, because the band name is
		// the whole point of the title and it needs the full SERP budget in a share preview.
		title: { absolute: title },
		description: `An indicative ${result.indicative} out of 140 across eleven dimensions of AI maturity in the engineering workflow. The band is the finding; the scale moves in ten-point steps.`,
		// 4.2 million codes is 4.2 million thin pages, and this site's value is a small number
		// of substantial ones. `follow` stays true so the links out still count.
		//
		// Do NOT add a Disallow for this path to app/robots.ts. A robots.txt disallow blocks
		// the unfurl fetchers at LinkedIn, Slack and X along with the indexers, which would
		// kill the social preview on exactly the shared links this page exists to create. A
		// meta directive only works if the page stays fetchable. Leave that file alone.
		robots: { index: false, follow: true },
		openGraph: {
			title,
			description: `AI Maturity Assessment: ${result.band}`,
			// Re-declared because a child openGraph replaces the parent's rather than merging.
			siteName: "Steve Bolton",
			images: [
				{
					url: `/assessment/og/${bandSlug(result.band)}`,
					width: 1200,
					height: 630,
					alt: result.band,
				},
			],
		},
	};
}

export default async function ResultPage({ params }: { params: Promise<{ code: string }> }) {
	// Params are a Promise in Next.js 16. Reading `.code` without awaiting gives undefined,
	// and every result would silently render the invalid-link page.
	const { code } = await params;

	const answers = decode(code);
	// A 200 on a URL that never existed is a soft-404 and an SEO liability. This sends a real
	// 404 and renders the segment-scoped not-found file next door, so the reader gets copy
	// about clipped assessment links instead of the site-wide "This page does not exist".
	if (!answers) notFound();

	const result = score(answers);

	return (
		<>
			<header className="container pt-20 md:pt-24">
				{/* The band is the subject, so it is the h1: larger than the number, by type scale. */}
				<h1 className="text-ink">{result.band}</h1>

				<p className="lead mt-6 max-w-[60ch] text-ink-2">{result.narrative}</p>
				<hr className="rule--double mt-12" />
			</header>

			<Section className="pt-0 md:pt-0">
				{/* The box score: the figure between two double rules. */}
				<div className="doc-block py-10">
					<h2 className={`${HEADING_CLASS} text-title`}>Indicative score</h2>
					<p className="font-display text-display-s leading-none tracking-[-0.02em] text-ink">
						<span className="num">{result.indicative}</span>
						<span className="text-muted"> / 140</span>
					</p>
					{/* The limitation is said in words, not left to the word "indicative". */}
					<p className={`${PROSE_CLASS} mt-6`}>
						Read that as a position, not a measurement. One question per dimension means the scale
						moves in ten-point steps, so a single answer moving from Partly to Yes can carry you
						across a band boundary. The band above is what carries the meaning. A precise figure out
						of 140 needs the full framework, which asks 106 questions rather than eleven.
					</p>
				</div>

				<hr className="rule--double" />

				<div className="doc-block pt-10">
					<h2 className={`${HEADING_CLASS} text-title`}>Blind spots</h2>
					{result.blindSpots.length > 0 ? (
						<>
							<ul className="border-t border-rule">
								{result.blindSpots.map((name) => (
									<li
										key={name}
										className="border-b border-rule py-3 font-display text-lg text-ink"
									>
										{name}
									</li>
								))}
							</ul>
							<p className={`${PROSE_CLASS} mt-6`}>
								{result.blindSpots.length === 1
									? "That is the dimension where"
									: "Those are the dimensions where"}{" "}
								the honest answer was “Not sure”. It is not a low score. It is a gap in what the
								organisation can see about itself, which is a different problem and usually a more
								useful one. Some of these sit outside the score entirely, so they do not move the
								number at all; that does not make them smaller.
							</p>
						</>
					) : (
						<p className={`${PROSE_CLASS} mt-6`}>
							None named: you had a real answer for all eleven dimensions, which is less common than
							it sounds. One sanity check is worth the minute it costs: the dimensions leaders are
							surest about are often the ones measured least.
						</p>
					)}
				</div>

				<div className={BLOCK_CLASS}>
					<h2 className={`${HEADING_CLASS} text-title`}>Confidence</h2>
					<p className="font-display text-2xl text-ink">{result.confidence}</p>
					<p className={`${PROSE_CLASS} mt-6`}>
						{result.unsureCount === 0
							? "Every dimension got a definite answer, so this reading rests on what you know rather than on what you assume."
							: `${result.unsureCount} of the eleven answers ${
									result.unsureCount === 1 ? "was" : "were"
								} “Not sure”, so the number is carrying less weight and the list above is carrying more.`}{" "}
						That is a finding rather than a penalty. Being able to name what you cannot see is the
						part of this that survives contact with a real conversation.
					</p>
				</div>

				<div className={BLOCK_CLASS}>
					<p className={PROSE_CLASS}>
						This page is rebuilt from the link every time it is opened. Your answers are in the URL
						and nowhere else, so there is nothing on my side to leak or to lose, and nothing to come
						back for. Keep the link and send it to whoever needs to see it.
					</p>
					<p className={`${PROSE_CLASS} mt-6`}>
						The useful next step is not more of this. It is deciding which of the above to fix
						first, given the architecture and the team you actually have rather than the ones a
						framework assumes.
					</p>
					<div className="mt-10">
						<CtaButton href="/thinking" variant="secondary">
							Read the thinking behind it
						</CtaButton>
					</div>
				</div>
			</Section>
		</>
	);
}
