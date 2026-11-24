# Stage 7 — Profit (v4)

## Intended behavior

`prompts/04-solo-diy-farmer.md` §3.7 asks whether a fixed-seed 365-day solo year ends with positive NAV under one person's hours.

## Current state

**PARTIAL at benchmark level (v3 S11 downgraded).** `docs/reference/scripted-year-baseline.json` seed 1/2/3 report −478,835 / +945,707 / +1,469,650 cents profit — 2/3 profitable, seed 1 `profitable: false`. `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 now only defines the published-flag threshold; `:40-55` fails closed when a published flag disagrees with recomputed profit (both directions), not whenever a seed is unprofitable. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks and `README.md:3` mirrors it — **S12 is FIXED** (the stale contradiction is gone).

**Honest limit.** No new no-hire-pure driver probe was run in v4; the v3 solo-pure profit figures (−5,634,594¢ seed 1) belong to the pre-rebalance economics and are not asserted as current. The reference still has an unprofitable seed 1 (−478,835¢), and no no-hire band exists; only truthful publication is fixed.

## Fix

If a strict no-hire profit claim is required, publish a dedicated no-hire driver band through the sanctioned reference scripts; do not add an arbitrary local constant.

## Verdict

Benchmark profitability is honestly published (2/3 profitable, seed 1 unprofitable) and the doc is corrected; solo-pure profit is an open measurement gap.
