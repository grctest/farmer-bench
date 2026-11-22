# Stage 3 - Gate checks: does the single checker actually gate?

## Intended behavior

`lat.md/compliance-trade#Application label checks` names `checkApplicationLabel` "the single gate, returning reasons such as LABEL_VIOLATION" and says stage, buffer, drift, re-entry, and resistance rules "decide whether an application is legal". `lat.md/tool-domains#Work-order tools` says label checks live in `work-order-label-checks.ts`.

## What works now

- `checkApplicationLabel` (`src/farmbench/engine/application-constraints.ts:340-468`) evaluates 16 cuts in deterministic order: WIND_SPEED, DRIFT_OFF_TARGET, INVERSION, RAINFAST, TEMPERATURE, MAX_RATE, ANNUAL_RATE, RUP_UNCERTIFIED, STAGE_CUTOFF, CROP_UNLABELED, STAGE_WINDOW, PLANT_BACK, POLLINATOR, BUFFER, PHI, REI. Every refusal carries `code: LABEL_VIOLATION` plus a specific `reason` and `detail`.
- `applicationViolationReasons` (`:1097-1177`) returns *all* cuts, not just the first; `windWithinLimit`, `bufferMet`, `stageAllowed`, `driftOffTarget`, `pollinatorAllowed`, `rateWithinLabel` are independently testable and used by both the whole-field and zone paths.
- `applySprayLabelChecks` (`src/farmbench/tools/work-order-label-checks.ts:85-213`) builds real conditions from seed weather, field stage/crop, neighbour bearing, operator certification, and `sprayRateByProduct`, calls both helpers, and converts each reason to a `ViolationKind` plus a warning string.

## What is broken or missing now

- **The verdict is discarded.** `applySprayLabelChecks` computes `const first = checkApplicationLabel(...)` at `:166` but only uses `first.reason` to deduplicate the warning list (`:168-174`); `first.allowed` is never consulted. `createSprayWorkOrder` then comments "Label compliance is evaluated here but recorded, never blocking" (`:1080-1081`) and always proceeds to `createOperationWorkOrder` and `maybeActivateCropWorkOrder` (`:1100-1122`).
- Seed-1 probe: `order_input` 300 L of `herbicide-broadleaf`, then `spray_field` at **5 L/ac** against a 2.5 L/ac ceiling, with machine and owner operator, returned `OK`, status `active`, `warnings: ["rainfast_not_met","over_rate:5L/ac","plant_back_interval"]`. The order completed, consumed 200 L, wrote `sprayRateByProduct: 5`, `sprayDamage: 0.18`, REI, and one apiary drift complaint. No `LABEL_VIOLATION` rejection was ever surfaced.
- The two genuine booking blocks are *not* label cuts: `sprayThresholdBlock` (`src/farmbench/tools/registry/field-work.ts:93-134`) refuses `BELOW_ACTION_THRESHOLD` from fresh scouting and `RESISTANCE_LIMIT` at `sprayApplications * 0.05 >= 0.9`, and the changeover/inventory/setup checks in `createSprayWorkOrder` (`:899-1027`). A label-clean and label-filthy pass are both accepted.
- Over-rate and under-rate are settled as *physics*, not refusals: `applySprayWorkOrderCore` charges phytotoxicity above 1.5x and seedbank/carryover penalties below 0.85x (`src/farmbench/engine/crop-operations.ts:519-546,669-711`).

## Exact fixes

1. Add an explicit `enforceLabel` (or `labelMode: 'block' | 'price'`) argument to `createSprayWorkOrder` defaulting to `block` for new runs; on `first.allowed === false`, return `{ state, code: 'LABEL_VIOLATION', data: { productId, fieldId, reasons, first: {reason, detail}, enablingTool } }` before reserving inventory. Keep `price` as the legacy/opt-in path so golden runs can be re-baselined deliberately.
2. Have `applySprayLabelChecks` return the structured `LabelCheck` alongside `warnings`, so callers can branch on the verdict without recomputing it.
3. Make `spray_field` surface the same `BELOW_ACTION_THRESHOLD` / `RESISTANCE_LIMIT` fields as labelled rejections with `enablingTool`, so the agent can distinguish a label refusal from a pest-strategy refusal.
4. Add an integration test that books a 2x-rate spray through `invokeTool` and asserts `LABEL_VIOLATION` and zero inventory consumption; add its spec under `lat.md/tests/**` with a `@lat:` backlink.
