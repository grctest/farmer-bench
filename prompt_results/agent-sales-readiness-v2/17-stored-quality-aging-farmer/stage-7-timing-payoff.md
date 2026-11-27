# Stage 7 — Timing payoff

Check: Under `--seed 1`, compare early sale, late-aged sale and dried-late sale; the cash gaps must be real.

## What works

Source-verified gaps: US No. 1 (0 haircut) vs US No. 3 (0.05) vs sample (0.15) from `grade-discounts.ts:29,31,45` and the 60/120/240-day ladder in `crop-quality.ts:1872-1880`; drying can restore high-moisture lots to US No. 1 (`crop-quality.ts:1841-1853`). All pass through the live sale price chain (`markets.ts:763`, `markets-tool-sell-spot.ts:522`).

## What is broken or missing for an AI agent

No seed-1 runtime comparison was executed; no cash gap is quantified. A late dried lot only recovers moisture damage, not day-based aging, so the three routes are not a simple monotonic ladder.

## How to fix

Add a three-lane seed-1 counterfactual (early / aged / dried-aged) with cash deltas and named receipt lines.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
