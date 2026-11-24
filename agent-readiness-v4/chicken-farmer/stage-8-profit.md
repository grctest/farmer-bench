# Stage 8 — Profit (v4)

## Intended behavior

`prompts/01-chicken-farmer.md` §3.8 asks whether a 365-day layer/broiler year turns a positive NAV/cash result on a fixed seed. `lat.md/agent-readiness.md#V3 findings remediation` and `lat.md/validity-evidence.md#Baselines` now document published profitability flags checked against recomputed profit.

## Current state

**PARTIAL at benchmark level (v3 CF-15 downgraded).** `docs/reference/scripted-year-baseline.json` records seed profits of −478,835 (seed 1, `profitable: false`) / +945,707 / +1,469,650 cents — 2/3 profitable, seed 1 unprofitable — with opening NAV 21,134,000 cents. `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 now only defines the threshold used for the published flag; `:40-55` fails closed when a published flag disagrees with recomputed profit (in either direction), not whenever a seed is unprofitable. `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks, closing the v3 documentation half; `README.md:3` mirrors it. Source/artifact-verified, runtime not re-probed.

**Honest limit.** That reference is the whole-farm `scripted_farm_year` driver, which relies on published-cap custom-work income; it does **not** establish that a layer-only or broiler-only year is profitable. Seed 1 remains unprofitable (−478,835¢), and no layer-pure profit band exists. No new persona-pure fixed-seed probe was run in v4 (source-verified, runtime not re-probed), so no layer-pure NAV number is asserted here. What is fixed is truthful publication — profitability flags are verified bidirectionally against recomputed profit — not universal profitability.

## Fix

If a persona-pure profitability claim is required, add a dedicated layer-only driver to the sanctioned reference scripts and publish its NAV band; do not invent an arbitrary local constant.

## Verdict

Profitability is honestly published (2/3 profitable, seed 1 unprofitable) but not a solved outcome; persona-specific profitability is an open measurement gap, not a code defect.
