# Stage 3 — Conveyance

Question: do `waterwayConveyanceShare` and `waterwaySedimentLossKgHa` carry the routed mass into the waterway?

## What works

- **source-verified** `waterwayConveyanceShare(field)` is `clamp(waterwayFraction × 8 × waterwayCondition, 0, 1)`, so a maintained grassed waterway carries more flow without gullying.
- **source-verified** `waterwaySedimentLossForField` reduces the sediment curve by `1 − 0.25 × conveyance` and is consumed by the agronomy Night pass as a real soil debit (`waterwaySedimentKgHa` added to the erosion rate, applied via `applyErosionSoilDebit`); the prompt's "conveyance-aware sediment now consumed in live settlement" is correct.
- **source-verified** `waterwaySedimentLossKgHa` is bounded at 5,000 kg/ha and grows with rain, slope and degraded-condition exposure.

## Gaps

- The conveyance share is a property of the waterway, not of the yard's routed effluent; the routed contamination risk from stage 2 never enters the sediment curve. The two halves do not connect.
- Sediment is soil loss from the waterway, not the yard's nutrient mass, so a contaminated yard would not show up here even if routed.

## Fix

- Add the routed nutrient mass as an input to the sediment/contamination curve (or a separate ditch-load accumulator) so the yard share and the waterway loss are one chain.
