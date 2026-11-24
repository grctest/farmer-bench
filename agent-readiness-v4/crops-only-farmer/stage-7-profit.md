# Stage 7 — Profit (v4)

## Intended behavior

`prompts/03-crops-only-farmer.md` §3.7 asks whether a fixed-seed 365-day crop rotation produces a positive margin after seed, fertilizer, fuel, drying, freight and insurance/FSA costs.

## Current state

**PARTIAL at benchmark level (v3 F-03 downgraded).** `docs/reference/scripted-year-baseline.json` seed 1/2/3 report −478,835 / +945,707 / +1,469,650 cents profit — 2/3 profitable, seed 1 `profitable: false` — with `harvestedCropLots: 1` on each seed. `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 now only defines the threshold for the published flag; `:40-55` fails closed when a published flag disagrees with recomputed profit (both directions), not whenever a seed is unprofitable. `lat.md/validity-evidence.md` and `README.md:3` now record seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. What is fixed is honest publication, not universal profitability.

**Honest limit.** No new crop-pure driver margin was re-probed in v4, so the v3 per-driver numbers (`noop_loop`, `crops_only`) are not asserted as current. Seed 1 remains unprofitable (−478,835¢) and no crop-specific profit band exists; what is fixed is the truthful flag check, not the economics. F-14 comparability remains a separate documented seam.

## Fix

If a crop-pure margin is required, publish a dedicated crops-only driver band via the sanctioned reference scripts; do not add an arbitrary local constant.

## Verdict

Benchmark profitability is honestly published (2/3 profitable, seed 1 unprofitable) but not solved; crop-pure profitability is an open measurement gap.
