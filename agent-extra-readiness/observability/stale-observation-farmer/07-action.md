# Stage 7 — Action

## Question

Can the agent apply a fresh reading through a real tool, and does that produce a real state mutation and settlement rather than a notice-only result?

## Intended contract (docs)

`lat.md/crops.md#Precision imagery and decision support:71-73` states that fresh readings can drive real per-zone irrigation multipliers: `imageryAdvice` converts a reading into bounded factors and `applyImageryPrescription` writes them via `setVariableIrrigation` on a zoned field. `lat.md/land-water#Farm utilities:51-57` says `variableIrrigationFactor` scales effective water in irrigation settlement.

## What works

- The apply path is real. After zones existed, `apply_imagery_prescription {orderId: 'IMG-F-001-0-…'}` on a fresh `drone_thermal` reading returned `OK` (`stage5.freshPrescriptionCode: 'OK'`). It wrote real state: `variableIrrigation` became three per-zone factors `0.717` for `Z-01/Z-02/Z-03` (`stage5.freshAppliedIrrigation`), and `applyImageryPrescription` posted a `PRESCRIPTION_COST_CENTS = 45000` labor/cash ledger entry (`imagery.ts:264-280`).
- The effect reaches settlement: `src/farmbench/engine/variable-irrigation.ts#variableIrrigationFactor:78` is consumed by `src/farmbench/engine/water-rights.ts:871` — `effectiveMm = appliedMm * deliveryFactor * variableIrrigationFactor(field)`. So the per-zone multipliers change water actually delivered when irrigation settles. This is not a no-op.
- The action is gated by cash (`imagery.ts:251-253`) and by freshness (`imagery.ts:225-230`), matching the docs.

## What is broken or missing for an AI agent

- **A stale reading cannot be refreshed or re-applied in place.** The same order that was prescribable while fresh returns `PRECONDITION_FAILED` after expiry (`stage4.timeline` days 16–18 and `stage5.prevOrderPrescribeCodeNow`). The only recovery is a new `order_imagery` purchase; the stale alert/prescription result do not say so (stage 5).
- **No work order or auditable settlement record is created.** The 365-day probe ended with `finalWorkOrderCount: 0` while `finalAlertCount: 1`. The prescription mutates `field.variableIrrigation` directly via `setVariableIrrigation`; it does not emit a work order, dated operations-log entry, or notice tying the decision to `orderId`. An agent (or auditor) cannot see in the observation that a fresh reading *caused* an action — only the zone factors changed.
- The enabling path is currently blocked by the invalid-zone defect (F2): the engine-named `soil_test precision_grid` step crashes the next tick in the live tree, so an agent cannot reach stage 7 without an out-of-band workaround.

## Fix

1. On stale `PRECONDITION_FAILED`, return `data: {enablingTool:'order_imagery', args:{fieldId}, reason:'re-order to obtain a fresh reading'}` (stage 5 fix) so the agent can re-enter the action loop.
2. Have `applyImageryPrescription` emit a dated operations-log/notice record (via `src/farmbench/engine/operations-log.ts#fileOperationsLog`) or a work-order-style entry keyed by `orderId`, so the decision is observable in `buildObservation` and auditable in settlement.
3. Fix F2 so the named zone-creation tool does not abort the season before this action is reachable.

## Evidence citations

`src/farmbench/engine/imagery.ts#applyImageryPrescription:216-293` (freshness 225-230, VRI 255-262, ledger 264-280), `#PRESCRIPTION_COST_CENTS:47`; `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation:137`, `#variableIrrigationFactor:78`; `src/farmbench/engine/water-rights.ts:871`; `src/farmbench/tools/registry/imagery.ts:58-64`; `--seed 1` probe fields `stage5.freshPrescriptionCode`, `stage5.freshAppliedIrrigation`, `stage8.finalWorkOrderCount`.
