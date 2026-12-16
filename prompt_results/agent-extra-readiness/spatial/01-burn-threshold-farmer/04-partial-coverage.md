# Stage 4 — Partial coverage

Question: is `workedFraction` used so an unworked cell contributes zero burn rather than lowering the mean burn of worked cells?

## What works

- **source-verified** burn is evaluated per cell, never as a field mean: an unworked cell's soil pool is unchanged, so its `burnFactorsForSoil` stays 1 and its quality stays near 1. The worked half carries its own burn; no average is taken across the worked and unworked halves for the burn factor itself.
- **source-verified** `spatial/coverage.ts#workedFraction` measures the share of mask-1 cells and is used by `advanceWorkOrder` for the mask/acres cross-check (`work-orders.ts:1262-1275`) and by `spatial-nutrients-spray-health.ts#coverageCappedRate` to scale a partial pass rate by `min(1, workedFraction)`, so a 2x rate over half a field cannot deposit double on the covered half.
- **source-verified** `qDayRollup` averages `qDay` per zone over all zone cells, but untouched cells keep the neutral allocation value 1 (`spatial/layers.ts:189`), so a half-worked zone is a true mean of burned and clean cells, not dilution of the burn by zeros.

## Gaps

- `coverageCappedRate` caps the *rate* by worked fraction; the actual application path (fertilizer/spray work orders) still deposits per worked cell. The parity claim (half-field at 2x equals whole-field at 1x) holds for deposit mass but not for burn, which is nonlinear in per-cell concentration - by design ("burn locally"), but not stated to the agent.

## Fix

- Document the nonlinearity in the agent-facing tool description: a 2x rate on half a field is not burn-equivalent to 1x on the whole field.
