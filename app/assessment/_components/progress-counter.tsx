"use client";

// The sticky "NN / 11 answered" indicator.
//
// Purely presentational: it holds no state, derives nothing, and persists nothing.
// The form owns the count and passes it down. Nothing here is load-bearing for
// submission — with JavaScript disabled this component simply does not render and the
// questions stay usable.
//
// Text, not a progress bar: the design keeps motion to state changes and prefers text to
// ornament.

export function ProgressCounter({ answered, total }: { answered: number; total: number }) {
	return (
		// Sits below the header via the --header-h token, one layer under the header.
		//
		// The status role below carries an implicit polite live region, so progress is
		// announced without interrupting. An assertive region would fire on all eleven
		// changes, which would be hostile.
		<div role="status" className="sticky top-16 z-[200] border-b border-rule bg-paper py-3">
			<div className="container">
				<p aria-hidden="true" className="byline">
					<span className="agate text-ink">
						{String(answered).padStart(2, "0")} of {total}
					</span>{" "}
					answered
				</p>
				{/* The natural-language form, so a screen reader does not read the visual
				    form as "zero three slash eleven". */}
				<span className="sr-only">
					{answered} of {total} answered
				</span>
			</div>
		</div>
	);
}
