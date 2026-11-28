# Stage 2 — Cold uplift: do per-species uplifts raise demand under freezing weather?

Purpose: verify `RUMINANT_COLD_UPLIFT`/`MONOGASTRIC_COLD_UPLIFT` are real and reached. **Verdict: real, but only inside the winter-season guard.**

## Design intent

`lat.md/livestock-systems.md#Nutrition and growth`:29; `lat.md/weather.md#Daily weather`:7.

## Source verification

- `grazing.ts:459-499` applies `RUMINANT_COLD_UPLIFT`/`MONOGASTRIC_COLD_UPLIFT` when `tMinC < 0` in `winterRationForHousing` `[source-verified]`.
- `livestock-tick.ts:983-1046` applies stored ration/uplift only when `winterActive = !isPastureGrowingSeason(cropYearDay)`; the `else if (tMinC < 0)` fallback at `:1033` is inside that guard (M4) `[source-verified]`.

## What works

A winter freeze raises feed need per head through species-specific uplifts, consuming reserves in the nightly tick.

## What is broken or missing for an AI agent

- **M4:** a hard freeze during the growing season produces no uplift despite the inline comment promising one `[source-verified]`.

## How to fix

Hoist the `tMinC < 0` uplift branch out of `winterActive`. See `findings-and-fixes.md` M4.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
