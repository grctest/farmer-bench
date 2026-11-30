# Stage 6 — Sediment

Question: are erosion losses settled with real consequences?

## Design intent

`lat.md/crops.md` describes soil erosion and waterway sediment loss as a fertility debit; `lat.md/land-water.md` ties waterway condition to conveyance.

## What works (source-verified + runtime-probed)

- `waterwaySedimentLossKgHa` (`tile-drainage.ts:608-626`) and `waterwaySedimentLossForField` (`:633-648`) quantify kg/ha with a grassed-waterway conveyance reduction. **Runtime-probed:** 30 mm × 3% slope gives 72 kg/ha with a sound waterway vs 148 kg/ha degraded.
- **Now settled (this pass):** `agronomy.ts:991-1001` computes `waterwaySedimentKgHa` from the live calculator, folds it into `erosionLossKgHa` (`:1002-1004`), derives `nightlySoilLossKgHa` (`:1005-1008`) and debits soil N/P/K via `applyErosionSoilDebit` (`:1010-1018`), writing `soil: erodedSoil` back (`:1021`). That reduces future fertility and yield — a real economic consequence. `observe-views.ts:2252` publishes the kg/ha figure to the agent.

## What is broken / missing for an AI agent

- The settlement is only triggered when `drainage.tileInstalled === true` (`agronomy.ts:992`); a degraded waterway on a non-tiled field still shows sediment in status but does not debit soil. There is still no direct cents/kg price in `scoring.ts#environmentalQualityBreakdown` (it prices N/compaction/stone), so the waterway degradation itself remains unpriced in the environmental NAV score.

## How to fix

Extend the nightly debit to any field with a `waterwayCondition` record, and add a published cents/kg sediment term to the environmental-quality NAV component. This is a downgrade from the prior "unpriced" finding, which is resolved by the soil debit.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: `waterwaySedimentLossKgHa` (`tile-drainage.ts:608-626`) and `waterwaySedimentLossForField` (`:633-648`) quantify kg/ha with a grassed-waterway conveyance reduction. Runtime-probed: 30 mm × 3% slope gives 72 kg/ha with a sound waterway vs 148 kg/ha degraded. Governing symbols re-verified in `src/`: `blowoutProbabilityForField`, `runoffForField`. Leading caveat: [High] the profit lens prices soil fertility, direct repair can charge twice and repair never restores the waterway.
