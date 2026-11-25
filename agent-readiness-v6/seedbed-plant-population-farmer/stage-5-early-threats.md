# Stage 5: Early threats — seedbed-plant-population-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`createAgronomySystem`, `frostKillFactor` and `crustingEmergenceLossFraction` into stand loss; `get_replant_advice` and `get_field_status` before `plant_field replant:true`; failed-stand gating, remaining-GDD feasibility, zone behaviour and `terminate_crop` recovery; no automatic replanting.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_replant_advice` (`*`), `plant_field` (`*`) with `replant` key, `terminate_crop` in `fieldWorkToolEntries` | source-verified |
| Provider schema / fallback / aliases | `replant` and `plantingDay` present in closed schemas | source-verified |
| Dispatcher validation | Night mutation refusal; `replant` accepted as boolean/string/numeric in handler | source-verified |
| Handler | `get_replant_advice` returns trigger, crust loss and feasibility; `createPlantingWorkOrder` returns `REPLANT_REQUIRED` with replant economics when a failed stand has no `replant:true` | source-verified |
| Engine mutation | `createAgronomySystem` computes `crustEmergenceFactor` via `cropWeatherStress` and `frostKillGate` into stand quality/failed-stand kill | source-verified |
| Scheduler / Night caller | Night stress pass in `createAgronomySystem` updates stand stage/health; no automatic replant work order is created | source-verified |
| Persisted state / invariants | `field.cropStand.stage='failed'`, `crustLossPct`, `replantRecommended` persist | source-verified |
| Observation / alert | Advice publishes `replantRecommended` and enabling `plant_field` | source-verified |
| Ledger / NAV / scoring | A failed stand accrues ~0 value; replant pays seed again only when explicitly requested and bound | source-verified |

## Positive path

A thin early stand triggers advice, the agent calls `plant_field replant:true`, the old failed stand is replaced and the new stand re-prices establishment.

## Negative / guard path

`REPLANT_REQUIRED` blocks a normal replant without the flag; `replantTriggered` only covers corn/soybean; a late season returns infeasible advice. The `*12` advice multiplier can disagree with the `*15` gate multiplier (M-57-2).

## Exact source citations

- src/farmbench/tools/registry/observability.ts#get_replant_advice
- src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder
- src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction#replantTriggered#replantFeasible#frostKillFactor
- src/farmbench/engine/crop-zones.ts#cropWeatherStress
- src/farmbench/engine/agronomy.ts#frostKillGate#createAgronomySystem

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-57-2 (Medium)** — replant feasibility advice and gate use different remaining-GDD multipliers.
