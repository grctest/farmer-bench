# Stage 6 — Planting calendar: right, too early, too late (`corn_early`)

**Stage verdict:** Partially functional (technical support). Final-planting day 155, non-RMA void factor and calibrated/cold-soil gates are live; catalog window unwired (CE-07) and no insurance/prevented-planting fallback (CE-04). Economic result: not verifiable.

## Evidence matrix

| Material claim | Evidence class | Source symbol / file:line | Result |
|---|---|---|---|
| Catalog window Apr 10–May 25, optimum Apr 15–May 5, final day 155 non-RMA | committed-artifact / source-verified | `catalog/data/crops/corn_early.json:11-31`; `engine/timing-curves.ts#FINAL_PLANTING_DAYS:744-753`, `:721-722` | Pass (data + live deadline) |
| `PLANTING_SLOPES` aliases `corn_early → corn` (optimum day 121, late 0.009 vs early 0.004) | source-verified | `engine/timing-curves.ts#PLANTING_SLOPES:34-40`, `#TIMING_CROP_ALIASES:155-176` | Pass |
| `plantingDateYieldFactor` / `calibratedPlantingYieldFactor` live | source-verified | `engine/timing-curves.ts#plantingDateYieldFactor:138`, `#calibratedPlantingYieldFactor:315`; caller `crop-completion.ts:490-503` | Pass |
| `soilTemperatureGate` / `calibratedPlantingSoilTempGate` (10 °C) live | source-verified | `engine/timing-curves.ts#soilTemperatureGate:179`, `#calibratedPlantingSoilTempGate:335`; `registry-work-order-planting.ts:920-943` (cold gate blocks at zero germination) | Pass |
| `finalPlantingCoverage` voids coverage and `FINAL_PLANTING_VOID_FACTOR=0.7` applied | source-verified | `engine/timing-curves.ts#finalPlantingCoverage:782`, `#FINAL_PLANTING_VOID_FACTOR:795`; `crop-completion.ts:504-514` | Pass |
| Catalog `planting.window` / `withinPlantingWindow` have no live callers; not in `get_crop_guide` | source-verified | `catalog/crops.ts#cropCalendarWindow:178`, `#withinPlantingWindow:192` (no callers); CE-07 | Fail |
| Crusting/replant live: `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics` | source-verified | `engine/timing-curves.ts:363, 425, 690-712`; `engine/crop-zones.ts:1309`; `get_replant_advice tools/registry/observability.ts:1298-1353` | Pass |
| Replant work order rebinds seed/labour/machine | source-verified | `registry-work-order-planting.ts:899` (`replant:true`), `:1023-1061` (seed+bind/queue); `registry/scheduler.ts:775-793` (auto-replant order) | Pass |
| Early-maturity planting not mis-scored against full-season slopes | source-verified | `calibratedPlantingCropForCrop('corn_early')='corn'` (`timing-curves.ts:305-312`) — same slope as corn; CE-06/CE-07 nuance | Partial |
| Prevented-planting/insurance coverage absent for `corn_early` | source-verified | CE-04: `tools/registry/insurance.ts:69-76`, `engine/calibrated-finance.ts:132-159` | Fail |

## Full trace

**Public tool / action + exact schema.** `plant_field` (field_work, `*`, generated closed schema; required alternatives `[field_id|fieldId]`, `[crop|cropId|crop_id]`, `[seed_units|seedUnits]`, `tools/registry.ts:262-266`; optional `finalPlantingOverride`, `replant`, `variety`, `machine_id`, `operator`, `trafficOverride`, `frostOverride`, `seedLotId`, `seedPlateId`, `meterSetting`). `get_replant_advice` (observe, read-only) accepts `fieldId`/`field_id`, `crop`, `plantingDay` (`observability.ts:1298-1353`). `buy_crop_insurance` (insurance, M/A/E) accepts `crop`, `coverageLevel`, `insuredAcres`, `fields`, ignores caller `aph`/`price`/`premiumRate`/`subsidyPct` (`tools/registry/insurance.ts:65-147`).

**Registration / availability predicate.** `plant_field` registered once in `fieldWorkToolEntries` (`field-work.ts:86-116`), phase `*`; insurance tool uses RMA deadline 74 (`currentDay > salesClosingDay` → `DEADLINE_PASSED`, `insurance.ts:97-108`). `availableToolsForState` applies phase/domain predicates only; no hidden `corn_early` gate.

**Handler.** `createPlantingWorkOrder` computes `plantingJanDay = janDayOfYearFromRunDay(state.clock.day)` (`registry-work-order-planting.ts:152`), warns past-final-planting uninsured (`:153-161`), checks seedbed/temperature gates (`:920-943`), resolves seed inventory (`:1046-1058`), and binds/queues work (`:1059-1067`). The `finalPlantingOverride` flag restores coverage in `finalPlantingCoverage` (`:787`).

**Engine mutation.** Creates `plant_crop` work order with `populationFactor`, `seedQuality`, `varietyEffect`, `finalPlantingOverride`, `replant` in `effectData` (`:887-912, 1005-1022`); posts seed expense on success (`:1069+`). Settlement at completion computes `plantingFitness` × `lateInsuranceFactor` (`crop-completion.ts:490-514`) and sets stand `gddTarget` (`:644`).

**Scheduler / Night caller.** `runScheduler` completes the order and calls `applyCropWorkOrderCompletion` (`engine/scheduler/index.ts:1674`, `crop-completion.ts:1397`). Stand advances nightly via agronomy (`agronomy.ts`).

**Persisted state + invariants.** Work order `status`, `effectData.kind='plant_crop'`, `finalPlantingOverride` type checked by `invariants-foundation.ts:737-738`; stand `plantingDay/Year`, `gddTarget`, `seedQuality` hashed. `assertStateInvariants` enforces operation/effect coupling and uniqueness (`engine/state/invariants.ts:89`).

**Observation / alert.** `plantingWindowDeadlines` publishes final-planting deadline with `enablingTool:'plant_field'` (`tools/work-order-planning.ts:201-232`); `plant_field` result includes `plantingWindow` and `rankedVarieties` (`registry-work-order-planting.ts:1091-1102`); `get_replant_advice` publishes feasibility and enabling tool. `buy_crop_insurance` returns `UNSUPPORTED_CROP` with allowed list `[corn, soybean]` for `corn_early` (CE-04).

**Ledger / NAV settlement.** Seed expense posts at planting; the 0.7 void factor lowers `yieldPotentialPerAcre` and therefore lot value at harvest (`crop-completion.ts:504-514, 577-603`). There is no prevented-planting receivable for `corn_early`.

**Exact source symbols.** `engine/timing-curves.ts#PLANTING_SLOPES:34`, `#TIMING_CROP_ALIASES:155`, `#FINAL_PLANTING_DAYS:744`, `#finalPlantingCoverage:782`, `#FINAL_PLANTING_VOID_FACTOR:795`, `#replantTriggered:425`; `engine/timing-curves.ts#crustingEmergenceLossFraction:363`; `tools/registry-work-order-planting.ts:152-161, 920-943, 1005-1067`; `tools/registry/insurance.ts:69-76`; `tools/work-order-planning.ts#plantingWindowDeadlines:201`.

**Gate assessment.** Exposed/Reachable/Executed/Effective/Observable/Settled: Pass for the live deadline/gates. Effective partial for window exposure (CE-07) and fallback (CE-04). Repeatable: not probed.
