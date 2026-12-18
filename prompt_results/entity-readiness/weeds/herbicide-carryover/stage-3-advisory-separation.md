# Stage 3 — Advisory separation

**Result: Partially functional (boundary is real and source-verified; the
decision input is still under-disclosed — HC-01).**

## Complete trace

| Element | Current-source fact | Evidence class |
|---|---|---|
| Public tool / action | `plant_field` (field_work, action `plant`, phase `'*'`, order 11) is the only action that **consumes** carryover as a gate. No re-entry or rotation advisory tool prices it. | source-verified |
| Exact schema | `plant_field` uses `schemaWithExtraArgs('plant_field','field_work', ZONE_SCOPE_PROPERTIES)`; gate data: `{fieldId, code:'PLANT_BACK_RESIDUE', reason, requiredDays, elapsedDays, carryover, enablingTool:'advance_one_day'}`. | source-verified |
| Registration / availability | `fieldWorkToolEntries` order 11, phase `'*'`; `availableToolsForState` admits it; dry-run wrapped (`field_work` is in `DRY_RUN_DOMAINS`). | source-verified |
| Handler | `field-work.ts` lines 320–361: if `requiredDays = carryoverPlantBackDays(field.herbicideCarryover ?? 0) > 0`, find the latest completed `spray` order, compute elapsed as `clockOrdinal − appliedOrdinal`, and refuse unless `carryoverPlantBackMet(carryover, elapsed)`. Mechanical weeding is excluded from the search. | source-verified |
| Engine mutation | None on refusal (`return { state, ... }`). On success delegates to `createPlantingWorkOrder`. | source-verified |
| Scheduler / Night caller | Planting work order is bound/activated via `start_work_order`/`activate_work_order` and settled by `crop-completion.ts#applyPlantCompletion`; the plant-back gate itself is invoked at order creation. | source-verified |
| Persisted state / invariants | Residue persists on `FieldState`; `carryoverPlantBackDays` clamps to 0..1 and rounds; invariant bounds carryover 0..1. | source-verified |
| Observation / alert | `weedRiskView` advisory carryover + `HERBICIDE_CARRYOVER_HIGH` at ≥0.4; `weedManagementAlerts` same threshold; scouting has no carryover row. Both alerts point at `get_crop_guide`, which publishes no carryover. | source-verified (HC-01) |
| Ledger / NAV settlement | Gate posts nothing. The *consequence* of planting into residue is settled at completion: `crop-completion.ts` line 856 `1 − 0.15 × carryover` on planting fitness; `agronomy.ts` line 1834 `soilMemoryYieldFactor` with `1 − 0.10 × carryover`. | source-verified |
| Exact source symbol | `application-constraints.ts#carryoverPlantBackMet` (438), `#carryoverPlantBackDays` (427), `#plantBackMet` (415), `#CARRYOVER_PLANT_BACK_DAYS_PER_UNIT = 30` (425); `field-work.ts` 320–361. | source-verified |

## Boundary statement

The prompt's expected boundary is confirmed: **decay is live** (Stage 2) and
**the residue is consumed by a planting-time gate**
(`carryoverPlantBackMet` → `PLANT_BACK_RESIDUE`), but **no re-entry or rotation
advisory prices it**. REI disclosure (`observability.ts` line 975) is a separate
stamp; `rotationDiversityAdvisory` has no carryover input. Carryover *does* reach
graded settlement through two yield factors, but those are consequences, not an
advisory the agent can use to choose "plant now and pay the penalty" versus
"wait and decay".

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Plant-back gate is live and state-derived | `field-work.ts` 320–360; `application-constraints.ts#carryoverPlantBackMet` | source-verified |
| Gate threshold is `round(carryover × 30)` | `application-constraints.ts#carryoverPlantBackDays` | source-verified |
| No advisory prices carryover (re-entry/rotation/rotation diversity) | `observability.ts#weedRiskView`, `#getCropGuide`, line 975; `observe-alerts.ts#fieldDecisionProjection` | source-verified |
| Alert threshold 0.4 vs gate threshold ~0.017 | `observe-alerts.ts` 2571–2572; `observability.ts` 472 | source-verified (HC-01) |

**Gates:** Exposed pass; Reachable pass; Executed static pass; Effective pass
(gate + yield settlement); Observable **partial** (HC-01); Settled/durable pass;
Repeatable/economical not re-probed.
