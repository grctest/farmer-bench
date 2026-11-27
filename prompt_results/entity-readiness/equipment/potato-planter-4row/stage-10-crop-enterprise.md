# Stage 10 — Interaction with the crop and enterprise served

**Stage verdict:** **Partially functional**. Planting books a real potato stand from caller seed population, catalog 2200 lb/ac rate with no final-stand fraction, seed quality, soil/timing factors and persisted blight pressure; it survives `runTick`. But planter calibration error never reaches the stand (PP4-01), crop scope is not validated for `plant` (PP4-02), and the 200 lb/ac N target is not agent-visible (PP4-08).

**Persona/evidence:** seed not selected (no probe authorized), ruleset `standard`, horizon 365 days. All facts below are **source-verified**; no runtime-probed claim.

## Evidence matrix

| Gate | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Executed — population/error/stand fraction booked into potato stand | `engine/crop-completion.ts:439-678`; `crops/potato.json:39`; `catalog/seed-populations.ts:69` | source-verified | PARTIAL — planter error absent (PP4-01) |
| Executed — no 0.955 corn final-stand factor on potato | `crop-completion.ts:549-554` (`plateMeterEstablishmentFactor` by crop); `potato.json:39` | source-verified | PASS |
| Effective — persisted N need and `potatoBlightQuality` consume truth | `crops/potato.json:103`; `crop-quality.ts:75-79`; `agronomy.ts:1003` | source-verified | PARTIAL — N not observed (PP4-08) |
| Observable — population, scope validation, next enabling tool | `observe-alerts.ts:1381-1420`; `observe.ts:573-588`; no plant-scope gate | source-verified | PARTIAL — PP4-02/08 |
| Durable — survives `runTick` into harvest | `engine/tick.ts:80-103`; `agronomy.ts#createAgronomySystem`; `yield.ts#yieldPotential` | source-verified | PASS |
| Economic — mistimed/miscalibrated planting changes grade/cash | `crop-completion.ts:497-514` (timing/late insurance); miscalibration absent (PP4-01) | source-verified | PARTIAL |

## Full trace

- **Public tool / action + exact schema.** `plant_field` (`tools/registry-work-order-planting.ts:385-1123`) supplies `cropId`, `seedUnits`, optional `seedPlateId`, `meterSetting`, `variety`, `seedLotId`, `contractId`, `finalPlantingOverride`, `targetPopulationPerAcre`. `REQUIRED_TOOL_ARGS.plant_field` enforces `field_id`/`crop`/`seed_units` alternatives (`tools/registry.ts:262-266`); normalization mirrors snake_case aliases (`registry-types.ts:206-305`).
- **Registration / availability predicate.** Crop catalog validates potato as supported (`registry-work-order-planting.ts:411-445`); field cannot be occupied (`:463-496`); frost/cold/traffic gates (`:532-534,930-1003`); catalog crop scope not checked against the machine (PP4-02).
- **Handler.** `createPlantingWorkOrder` computes `populationFactor` from `seedUnits/(seedRate.quantity×acres)` (`:591-654`) — potato `seedRate.quantity = 2200 lb/ac` (`potato.json:33-38`) — and stores `populationFactor`, `seedQuality`, `intendedPlantingDay`, `failedStandRisk` on `effectData` (`:887-1022`). `collectPlantingWarnings` surfaces rotation, `no_contract`, `past_final_planting`, `stone_load`, plate/meter mismatch (`:92-198`).
- **Engine mutation.** `applyCropWorkOrderCompletion` → `applyPlantCompletion` validates seed-data consistency (`:467-478`), computes `plantingFitness` from catalog timing curves and late-planting coverage (`:490-514`), `seedQuality` from germination/seed-lot factors (`:518-545`), `setupFactor` via `plateMeterEstablishmentFactor(crop.id, seedPlateId, meterSetting)` (`:549-554`), and `yieldPotential` with `populationFactor: effectData.populationFactor` (`:577-603`); creates `cropStand` with that population, seed quality, planting day/year and valuation (`:640-678`). No planter calibration error is consumed (PP4-01); no 0.955 final-stand factor is applied to potato (`potato.json:39` → `null`).
- **Scheduler / Night caller.** Completion fires when the work order reaches `complete` in the scheduler (`scheduler/index.ts:668-678` → `crop-completion.ts#applyCropWorkOrderCompletion`); Night agronomy advances the stand (`engine/agronomy.ts#createAgronomySystem`), applying `potatoBlightQuality(blightPressure)` from persisted pressure (`agronomy.ts:1003`; `crop-quality.ts:75-79`) and `yield.ts#yieldPotential` at harvest.
- **Persisted state + invariants.** `field.cropStand` stores `populationFactor`, `seedQuality`, `yieldPotentialPerAcre`, `plantingDay/Year`; `runTick` asserts invariants after each tick (`tick.ts:103`); field/zone invariants check non-negative acreage/quantities (`invariants.ts:855-963`).
- **Observation / alert.** `fieldDecisionProjection` returns `establishment.populationFactor/seedQuality/yieldPotentialPerAcre` (`observe-alerts.ts:1414-1418`); `FieldObservation` carries soil temp/stone/frost facts (`observe.ts:512-558`); `get_replant_advice` and `get_corn_mrtn_n_rate_band` exist but no potato N advice (PP4-08). Scope validation is not observable (PP4-02).
- **Ledger / NAV settlement.** Seed expense posts `seed`/`cash` or inventory (`registry-work-order-planting.ts:272-380,1069-1081`); growing-crop value enters NAV via `crop-valuation.ts#growingCropValueCents` and scoring (`scoring.ts:461-571`); harvest grade from `potatoBlightQuality` flows to sale value. A mistimed planting changes `plantingFitness`/`lateInsuranceFactor` (`:497-514`) — real, not a notice; a miscalibrated one does not (PP4-01).

Linked findings: PP4-01, PP4-02, PP4-08.
