# Stage 6 — NAV aggregation

The NAV structures bucket is no longer cosmetic: since the environmental-quality pass, a structure-condition write-down is folded into NAV alongside the raw resale sum, and the new `sell_structure` tool can actually realize it. The residual gap is proof — no committed scenario sells a structure — not aggregation wiring.

## What works

- `collectRawSums` sums `structure.resaleValueCents` once (`src/farmbench/engine/scoring.ts:371-399`, structures at `:388-391`) and `assembleNav` applies haircuts, feeding both holding and forced-liquidation bases (`:538,562`). [[lat.md/scoring#NAV and outcomes]]
- `environmentalQualityBreakdown` applies a real signed `structureConditionCents` write-down of `resale × (100 − condition)/100` per structure (`scoring.ts:270-283,351-362`), so the 6,500,000c opening structures are no longer marked at a flat full value.
- `sell_structure` realizes `resale × condition/100` (`src/farmbench/tools/registry/structures.ts:44-56,105-110`) — the same basis NAV uses — and removes the structure (`:164-166`), so a sale moves the bucket down and cash up in the same direction.
- Opening structures total 6,500,000 cents (`src/farmbench/engine/scenario.ts:59-108`), 30.8% of opening NAV 21,134,000 in the top-level reference.

## What is broken or missing for an AI agent

- **F-01:** the committed `structure_land_sale` baseline scenario never calls `sell_structure` (`src/farmbench/runner/scripted.ts:1156-1176`), so there is no artifact showing the structures bucket falling and cash rising together.
- `sell_structure` books `bookValueCents = resaleValueCents` (not the condition-adjusted NAV value; `structures.ts:111-116`), so the posted loss is the condition gap — economically correct but only interpretable if the agent knows the NAV write-down convention.
- No NAV bucket breakdown is exposed in the sale result data, so an agent cannot directly reconcile the transaction to the score without recomputing NAV.

## How to fix

1. Add the structure-sale step to the driver and publish opening/terminal structures bucket and cash deltas in the baseline.
2. Echo `navStructuresDeltaCents` and `navTotalDeltaCents` in `sell_structure` result data via `computeDetailedNav`.
3. Add a hold-vs-sell counterfactual asserting cash rises and the structures bucket falls by the same base.

## Evidence

`src/farmbench/engine/scoring.ts:270-283,351-362,371-399,538,562`; `src/farmbench/tools/registry/structures.ts:44-56,105-116,164-190`; `src/farmbench/engine/scenario.ts:59-108`; `src/farmbench/runner/scripted.ts:1156-1176`. [[lat.md/scoring#NAV and outcomes]] Probe unavailable (EIO), see F-10.
