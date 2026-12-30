# Stage 9 — Label, PHI, REI, plant-back and buffer gates

## Scope

Every spray work order enforces label rate, PHI, REI, plant-back and buffer setbacks before acceptance; PHI/REI violations block related harvest/field entry; plant-back persists on field history; gates are consumed at execution and published in observations.

## Stage verdict

**Partially functional** — hard gates exist and are consumed, but the buffer caller bypass (SPRAY-01), wind convention mismatch (SPRAY-02) and hardcoded REI (SPRAY-07) remain.

## Evidence matrix

| Layer | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Public tool / schema | `spray_field` accepts setting/rates/stage; `checkApplicationLabel` runs on every booking; `activate_work_order` re-runs `checkStandardSprayBlocks`. | `tools/registry-work-order-activation.ts` lines 770–800; `tools/registry-work-orders.ts` lines 2296–2340 | source-verified |
| Hard block set | `BLOCKING_LABEL_REASONS = {PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED}`; `STRICT_BLOCKING_LABEL_REASONS` adds stage/pollinator/max-rate/annual/RUP/wind/drift/rainfast/inversion. | `tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS`, `STRICT_BLOCKING_LABEL_REASONS` | source-verified |
| Rate | `labelRateExceeded` refuses `LABEL_RATE_EXCEEDED` at booking; `rateWithinLabel`/`annualRateWithinLabel` inside `checkApplicationLabel`; annual counter persists on `field.sprayRateByProduct` scoped to `sprayRateYearIndex`. | `engine/application-constraints.ts#labelRateExceeded`, `annualRateWithinLabel`; `engine/crop-operations.ts` | source-verified |
| PHI | `harvestAllowed` compares spraying day with pending harvest `dueDay`; harvest completion independently checks `harvestAllowedOrdinal(appliedOrdinal, phiDays, harvestOrdinal)` and dockage. | `engine/application-constraints.ts#harvestAllowed`; `engine/crop-completion-harvest.ts` line 963 | source-verified |
| REI | `reiUntilTickFromHours(completedClock.ticks, 12)` stamps `field.rei`; `reiEntryBlocked` blocks activation of any order on the field inside the window with `SAFETY_BLOCK`, unless `supervisorOverride` + `reiAcknowledgedBy` logs an `reiOverrideConsequence`. | `engine/application-constraints.ts#reiEntryBlocked`; `engine/crop-operations.ts` line 1128; `tools/registry-work-order-activation.ts` line 808 | source-verified |
| Plant-back | Settlement stamps `plantBackUntilDay/Year`, `plantBackAppliedDay/Year`, `plantBackRequiredDays`; create path blocks when `plantBackElapsedDays < label.plantBackDays`; residual-herbicide wait uses `carryoverPlantBackMet` on plant. | `engine/crop-operations.ts` lines 1188–1205; `tools/work-order-label-checks.ts#checkZoneSprayBlocks`; `tools/registry/field-work.ts` (plant) | source-verified |
| Buffer | `bufferMet(distanceToSensitiveM, label.bufferM)`; derived from `nearestSensitiveNeighbour` else `field.distanceToWaterM`; caller `bufferM` only tightens. | `engine/application-constraints.ts#bufferMet`; `tools/work-order-planning.ts#sprayLegalContextWithBuffer` | source-verified |
| Observation | `buildObservation` publishes `labelGateInputs` (product, rate, annual, distance, buffer, harvest day, hours since application, plant-back elapsed/required, mode of action, `enablingTool: get_spray_stop_status`). | `engine/observe.ts` lines 590–640 | source-verified |

## Trace summary

Booking refuses any legal-mirror cut; the label gate is a real hard gate. PHI is additionally enforced at harvest completion; REI blocks any field entry with a structured override path; plant-back stamps persist on the field and gate the next planting. Two mechanics are weak: the caller `bufferM` fallback (SPRAY-01) and the fact that the REI stamp is hardcoded to 12 h at settlement rather than read from the product label (SPRAY-07), plus the wind-direction mismatch (SPRAY-02).

## Findings referenced

- SPRAY-01, SPRAY-02, SPRAY-03, SPRAY-07.
