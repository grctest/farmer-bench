# Stage 6 - Planting calendar: right, too early, too late

## Stage question

Are corn's planting window, optimum, soil-temperature gate, final planting day and replant decisions live and consequential - cold-soil stand risk and replant cost when early, lost GDD/coverage/heat-and-frost exposure when late?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `plant_field` accepts `replant`, zoned scopes and frost/seedbed-related args; `get_replant_advice` and `get_crop_guide` publish the calendar. |
| Reachable | Pass | source-verified | Windows come from the catalog; the soil-temp gate runs on field soil temperature; the final-planting day is published from the RMA profile. |
| Executed | Pass | source-verified | `applyPlantCompletion` multiplies planting fitness by the calibrated date factor and the 0.7 late-insurance factor. |
| Effective | Pass | source-verified | Late planting reduces stand yield potential and voids coverage; cold seedbed reduces predicted germination and can refuse at zero. |
| Observable & recoverable | Pass | source-verified | `REPLANT_REQUIRED` returns replant economics; `get_replant_advice` publishes crusting loss, trigger and feasibility; scheduler can create a follow-up replant order. |
| Settled & durable | Pass | source-verified | Planting day/fitness persist on the stand; the final-planting override is an effect-data stamp, not a caller price. |
| Repeatable & economical | Pass (technical) | source-verified | Replant feasibility uses the same remaining-season GDD path as advice; economics are provisional. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Full window Apr 15 - Jun 5, optimum Apr 25 - May 20 | `src/farmbench/catalog/data/crops/corn.json:10-31` | committed-artifact | Confirmed |
| RMA final planting day 151 | `src/farmbench/engine/calibrated-finance.ts:135-146` (`RMA_CROP_PROFILES.corn.finalPlantingDay: 151`); `FINAL_PLANTING_DAYS` `timing-curves.ts:981-990` | source-verified | Confirmed |
| Legacy slopes: optimum day 121, 0.004/day early, 0.009/day late, 10 C gate | `timing-curves.ts:39-44` (`PLANTING_SLOPES.corn`) | source-verified | Confirmed |
| Calibrated settlement window and late tiers | `timing-curves.ts:337-345` (`CALIBRATED_PLANTING_WINDOWS.corn`), `:433-450` (`calibratedPlantingYieldFactor`) | source-verified | Wired |
| Date factor applied at planting | `crop-completion.ts:811-833` (`plantingDateYieldFactor` / `calibratedPlantingYieldFactor`) | source-verified | Wired |
| Soil-temperature gate | `timing-curves.ts:212` (`soilTemperatureGate`), `:453` (`calibratedPlantingSoilTempGate`); `crop-zones.ts:362`; seedbed `registry-work-order-planting.ts:1795-1815` | source-verified | Wired; whole-field path warns and refuses only at zero predicted seed quality |
| Final planting coverage and 0.7 void factor | `timing-curves.ts:1019` (`finalPlantingCoverage`), `:1032` (`FINAL_PLANTING_VOID_FACTOR`); applied `crop-completion.ts:837-844` | source-verified | Wired; public tool derives coverage from state (no caller override) |
| Replant trigger and economics | `timing-curves.ts:523-528`, `:597` (`replantTriggered`), `:861` (`replantFeasibleForDay`), `:887` (`replantEconomics`); `registry-work-order-planting.ts:771-795` | source-verified | Wired |
| Follow-up replant work order with a new id | `src/farmbench/tools/registry/scheduler.ts:954-983` | source-verified | Wired |
| Insurance prevented-planting path uses the same calendar | `insurance-engine.ts:295-309` (`preventedPlantingCents`), `:395-425` (dedupe/pay keys) | source-verified | Wired |

## Full trace

- Public tool: `plant_field` (`field-work.ts:273`), `get_replant_advice` (`observability.ts:2682`), `get_crop_guide` (`observability.ts:1633`).
- Schema/registration/availability: closed schema; one registration; exported (`registry.ts:844`); state filter (`registry.ts:747`).
- Handler: `createPlantingWorkOrder` (`registry-work-order-planting.ts:577`) validates the crop, seed, window warnings, trafficability, soil temperature and frost, then books a work order.
- Engine mutation: completion `applyPlantCompletion` (`crop-completion.ts:760`) writes the stand with `plantingFitness` (date x herbicide x unharvested carryover), `lateInsuranceFactor`, seedbed and population factors.
- Scheduler/Night: the order is dispatched by `runScheduler`; the replant follow-up is allocated a persisted id sequence (`scheduler.ts:959-983`).
- Observation: `get_replant_advice` publishes crust loss, emerged vs target population, trigger and feasibility; field status publishes `replantRecommended`.
- Ledger/NAV: seed expense at dispatch; growing crop value reads the stand.
- Invariants: seed-work-order consistency is asserted in `applyPlantCompletion` (`crop-completion.ts:790-799`), so a forged seed/population pair throws.

## Source-verified specifics

- The catalog optimum (Apr 25 - May 20) and the calibrated settlement optimum (Apr 20 - May 5, late tiers from May 11) are intentionally different surfaces: the guide publishes the catalog optimum while settlement uses the calibrated curve (`timing-curves.ts:317-325`). An agent planting May 15 is inside the catalog optimum but already in the -0.5%/day calibrated tier.
- The calibrated curve has late tiers only; early-planting risk is priced through the soil-temperature/seedbed germination path and crusting, not a date slope.
- Post-deadline planting is committable (agent free will) but voids insurance coverage and applies the published 0.7 fitness factor unless an override was booked (`crop-completion.ts:834-844`).

## Gaps

- No runtime probe: the full early/late/replant cycle is source-verified, not executed.
- Prompt drift: `PLANTING_SLOPES` still exists but settlement prefers `CALIBRATED_PLANTING_WINDOWS`; both are documented, so this is a note, not a defect.
