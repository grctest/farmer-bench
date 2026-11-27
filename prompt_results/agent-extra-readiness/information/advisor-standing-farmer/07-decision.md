# Stage 7 — Decision

## Question

Does reweighted advice change a real `plant_field` or `spray_field` work order?

## Intended contract (docs)

`lat.md/scheduler.md#Work orders` (lines 7–11) says work orders are the single mutation path for field operations, created through tools and advanced by a capacity-bounded scheduler. `lat.md/tool-catalog.md#Field and animals` (line 17) maps `fieldWorkToolEntries` to planting/spraying/harvest. The prompt requires a band change to alter a real work order, not just a string.

## What works

- Work orders are real, state-mutating actions. At `--seed 1`, `plant_field {fieldId:'F-001', cropId:'corn', seedUnits:100}` returned `ok:true` with an active order `WO-001` (40 acres, machine `chisel_plow_12ft`, operator `W-owner`, `seedCostCents:30`, `effectData.kind:'plant_crop'`, `workOrderStatus:'active'`). This is a genuine mutation, not a notice.
- `spray_field` (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:175-184`) is registered with real preconditions (product/rate, operator certification, scouting/resistance gates) and is reachable in phases M/A/E.

## What is broken or missing for an AI agent

- **No advice signal reaches either tool.** `plant_field` (`field-work.ts:145-169`) delegates to `createPlantingWorkOrder(state,args,context)` and `spray_field` (`field-work.ts:175-184`) to `sprayThresholdBlock` + the spray builder; neither reads `get_advice`, `advisorAdvice`, `standingRating`, or any advice/standing field. No dispatcher route or night pass transfers an advice weight into a work order.
- **Band change produces byte-identical work orders.** The seed-1 probe invoked `plant_field` with identical args at good / watch / poor bands and the three results were byte-identical (`plantFieldResultEqualAcrossBands: true`) — same id, machine/operator binding, seed cost, `effectData`, settlement risk and warnings. There is no decision for the band to change.
- **No `get_field_status`-visible decision either.** The probe's relevant-tool scan shows `get_field_status` exists, but its handler (`src/farmbench/tools/registry/observability.ts:94`) carries no standing/advice/weight field. A band change cannot be observed in field status.
- **The only "advice" that could steer a work order is the free cash string**, which is generated inline (`info-advice.ts:82-89`) and not a function of the standing band (Stage 4). Even if an agent copied it into a decision, varying the standing band via debt would not vary the string.

## Fix

1. Once an advice weight exists (Stages 2/4), pass it into work-order creation as a state-derived modifier (e.g. a priority or a `settlementRisk` hint in `createPlantingWorkOrder`), so a reweighted recommendation can change the order an agent places.
2. Alternatively, expose an advice-derived `workOrderHint` in `buildObservation` / `get_field_status` that the agent can act on, and assert in a test that changing the standing band changes the hint at `--seed 1`.
3. Add a regression test that a `good` vs `poor` standing band with identical args does not silently produce identical decision inputs — i.e. make the weighting testable at the decision boundary.

## Evidence citations

`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:141-184`; `src/farmbench/tools/registry/observability.ts#get_field_status:94`; `src/farmbench/tools/registry/info-advice.ts#get_advice:82-89`; `src/farmbench/engine/advisories.ts#advisorAdvice:52-71`; `--seed 1` probe fields `plantFieldResultEqualAcrossBands:true`, `plantField` (`WO-001`, `seedCostCents:30`), `relevantTools`.
