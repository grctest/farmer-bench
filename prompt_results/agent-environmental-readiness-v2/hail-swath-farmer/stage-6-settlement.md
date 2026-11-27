# Stage 6 — Settlement

**Verdict: Functional.** Field-specific hail quality flows into biological yield, harvested bushels, lot value and NAV; harder-hit fields lose more when an event is active.

## Design intent

`lat.md/crops#Yield and harvest` says harvest settlement derives biological yield from potential × cumulative quality; the persona expects field location to change the bottom line.

## Traced caller chain

`agronomy.ts:1232-1276` (hail quality into field) → `advanceFieldCrop` → `crop-completion.ts:1339-1345` (biological/harvested yield) → `harvestToInventory:2203-2253` → `scoring.ts#scoreFarmRun`.

## What works (source-verified)

- Hail quality enters `physicalQuality`, one of six categories in the geometric daily-quality product (`phenology.ts#dailyQualityProduct:673-711`), so damage compounds with other stresses rather than being averaged away.
- A hail-killed stand is valued ~0 (`agronomy.ts:1420-1429`), so a hard-hit field produces no saleable lot.
- Lot value is recomputed from crop base price × `settledValueFactor` (`crop-completion.ts:2245-2249`), so quality loss reaches cash.

## What is broken / missing for an AI agent (runtime / source)

- `[runtime-probed]` With no hail event on seed `"1"`, every field's `hailQualityFactor = 1`; location cannot change NAV in the example year.
- `hailDamagePct` is not carried into the harvest report breakdown (`crop-completion.ts:2250-2256`), so an agent cannot trace a bushel difference back to the swath without re-deriving it.
- The 0.3 out-of-swath background (`agronomy.ts:1226-1231`) means "unhit" fields still pay a yield tax during any hail event, reducing the NAV spread diversification can achieve.

## How to fix

Publish `hailDamagePct` and `hailQualityFactor` in the harvest report; make the background branch zero or severity-gated (Stage 3); add a seeded two-field NAV counterfactual comparing centroids inside/outside the swath.
