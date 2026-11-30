# Stage 7 — Profit (mite-seasonality farmer)

**Purpose.** Does a fixed-seed 365-day year reward seasonal mite timing and punish neglect or mistimed treatment, or are mites cosmetic?

## What works

A paired priced counterfactual is committed: `lotLens('mite-seasonality-farmer','honey lot grade',{100000 A}/{30000 processing},['treated','mite-loaded'])` (`lifecycle-drivers-environmental.ts:898-905`). `committed-artifact`. Mites are not cosmetic: seasonal growth drives health/honey/winter outcomes, mistimed forced treatment condemns honey and docks standing, and clean honey settles at a better grade. Baseline seeds 1–3 are `profitable:false` in `docs/reference/scripted-year-baseline.json` (benchmark-wide property).

## What is broken / missing

No new profit finding. The lens is a priced proxy over a honey lot seam; F39-02 means the agent's primary mite signal is noisy in the very weeks when timing matters.

## How to fix

After F39-02 lands, drive the careful/control arms through timed treatment vs neglect in the warm brood window and publish NAV/grade/condemnation deltas from the real settlement.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Committed `treated` vs `mite-loaded` lens exists (priced proxy). Governing symbols re-verified in `src/`: `normalizeCalibratedSpeciesId`, `DROUGHT_DEARTH_SEVERITY`. Leading caveat: [Medium] the mite alert still fires all summer at any load and the quality tool omits seasonality.
