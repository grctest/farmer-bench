# Stage 2 — Best and worst working conditions and assignment

## Scope

A good spray day (product in stock, calibrated sprayer, calm wind, open window, dry trafficable field, buffers respected, rested certified hand) binds; a bad day (high wind, rain, flowering crop with foraging hives, sensitive neighbour downwind, low skill, expired cert, full capacity) is rejected or priced before binding.

## Stage verdict

**Partially functional** — hard gates are live, but the drift-direction geometry is contradictory (SPRAY-02), the caller `bufferM` can become the sensitive distance on unstamped fields (SPRAY-01), and the new geometry helper is unwired (SPRAY-03).

## Evidence matrix

| Layer | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Public tool / schema | `spray_field` (`domain: field_work`, `phase: M/A/E`, `action: spray`); requires `product_id` (crop_protection, L) and `rate_l_ac`; optional setup, ticket, `bufferM`, `stopRule`, `strict`. `activate_work_order` re-checks. | `tools/registry/field-work.ts` order 15; `tools/registry-work-orders.ts#createSprayWorkOrder`; `tools/registry-work-order-activation.ts` | source-verified |
| Pre-booking drift hold | `spray_field` calls `driftComplaintRisk(state, weather, cropId)` and `sprayDriftDecision({risk})`; above tolerance returns `PRECONDITION_FAILED` with `code: DRIFT_RISK_EXCEEDED` and `enablingTool: get_drift_risk`. | `tools/registry/field-work.ts` invoke; `engine/application-constraints.ts#sprayDriftDecision` | source-verified |
| Weather window | `workWindowBlock(state, fieldId, 'spray')` gates lightning, trafficability and wildfire smoke (not wind/rain — those stay on the label path). | `engine/work-windows.ts`; `tools/registry/field-work.ts` | source-verified |
| Crop stage / neighbour sens. | Label check derives `cropStage` from the field stand, `coloniesForaging` from apiary + flowering, and `windTowardSensitive`/distance from `nearestSensitiveNeighbour`/`distanceToWaterM`. | `tools/work-order-label-checks.ts#applySprayLabelChecks`, `checkZoneSprayBlocks`; `tools/work-order-planning.ts#sprayLegalContextWithBuffer` | source-verified |
| Scouting / resistance gate | `sprayThresholdBlock` (resistance, threshold, scout requirement) refuses a booking with `ENABLING_TOOL_REQUIRED` / `SCOUT_REQUIRED` before chemistry. | `tools/registry/field-work.ts#spray_threshold_block`; `engine/application-constraints.ts` | source-verified |
| Rate / duplicate gates | `labelRateExceeded` refuses `LABEL_RATE_EXCEEDED`; `duplicateSprayForField` refuses a same-product pass within 7 days. | `engine/application-constraints.ts#labelRateExceeded`, `duplicateSprayForField` | source-verified |
| Inventory gate | Insufficient chemical returns `QUEUED` with `enablingTool: order_input`. Expired lots require override. | `tools/registry-work-orders.ts#createSprayWorkOrder` | source-verified |
| Worker qualification | Speciality/skill/certs checked at booking + activation (`operatorQualifiedForOperation`); PPE respirator required (`PPE_REQUIRED` → `buy_ppe`). | `engine/scheduler/index.ts#operatorQualifiedForOperation`; `tools/registry-work-order-activation.ts` | source-verified |
| Persisted state / observation | Spray effects persist `nozzleId`, `pressurePsi`, `boomHeightM`, `waterVolumeLPerAc`, `tankMixIds`, `sprayerMachineId`; observation publishes `labelGateInputs`, spray stop status and drift. | `engine/scheduler/work-orders.ts#WorkOrderState`; `engine/observe.ts#buildObservation` | source-verified |

## Trace summary

Assignment reads crop stage, weather, neighbour sensitivity, field distance-to-water and worker availability before binding. High wind, rainfast shortfall, inversion, pollinator bloom, stage cutoff, rate and annual cap are priced into `recordViolation` and warnings in standard policy and can be hard-blocked with `strict: true`; PHI/REI/plant-back/buffer/crop-unlabelled always block. Two defects limit correctness: `directionDelta` in `work-order-label-checks.ts` and `driftComplaintRisk` disagree on wind convention (SPRAY-02), and `bufferM` can substitute for distance on a field with no persisted setback (SPRAY-01).

## Findings referenced

- SPRAY-01, SPRAY-02, SPRAY-03, SPRAY-05.
