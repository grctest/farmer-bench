# Stage 4 — Weighting change

Question: does changing a standing band actually change the advice weighting, not just the displayed text?

## What works

- The numeric `standingWeight` does change with the band (1 → 1.25 → 1.5), and it is published.

## What is broken or missing

- Nothing consumes it. The lines are unchanged except the qualifier, and no subsequent computation multiplies by it: grep over `src/farmbench` finds `standingWeight`/`appliedWeighting` only in `advisories.ts` and the `get_advice` response literal. So the "weighting" is a label, not a weighting (F1, confirmed).

## Evidence

- Source-verified: `advisories.ts` lines 96–115; `info-advice.ts` line 399.
