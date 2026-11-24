# Stage 8 — Profit (v4)

## Intended behavior

`prompts/02-cow-farmer.md` §3.8 asks whether a 305-day lactation with a 60-day dry-off, or a calf-to-finish cycle, pays back inside 365 days on a fixed seed.

## Current state

**PARTIAL at benchmark level.** `docs/reference/scripted-year-baseline.json` reports seed 1/2/3 profits −478,835 / +945,707 / +1,469,650 cents — 2/3 profitable, seed 1 unprofitable. `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 now only defines the threshold for the published flag; `:40-55` fails closed when a published flag disagrees with recomputed profit (both directions), not because a seed is unprofitable. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks; `README.md:3` mirrors it. What is closed is the v3 "unprofitability was hidden" half, not universal profitability.

**Honest limit.** The reference is the whole-farm scripted driver; no dairy-pure 305-day payback was re-probed in v4 ("source-verified, runtime not re-probed"), so no new dairy NAV figure is asserted. The dry-off (F5 residual) and beef-growth (F6) gaps still bias any dairy/beef-pure measurement, and N2 attrition was not isolated.

## Fix

After wiring calibrated dry-off and cow growth curves, publish a dairy-only and a beef-only reference band with external economic data; do not patch arbitrary local constants.

## Verdict

Benchmark profitability is honestly published (2/3 profitable, seed 1 unprofitable) but not solved; persona-pure cattle payback remains an open measurement question.
