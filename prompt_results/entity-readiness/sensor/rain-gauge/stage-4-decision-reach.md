# Stage 4 — Decision reach

Verdict: **Pass**. Evidence class: **source-verified**. Frame `rain-gauge-audit-2026` / `standard` / default opening / 365 days — recorded, not executed.

Claim: a gauge reading changes at least one real scouting or intervention decision through the public surface, not merely a prettier prompt string.

## Complete trace

| Link | Exact source | Current behavior | Evidence class |
|---|---|---|---|
| Pest/weed scouting → treatment | `info-economy.ts#scout_field_visit` (`:625-787`), especially `:679-705` and `:706-758` | For `focus=pest|weed`, `sensorNoiseMultiplier(..., ['field_sensor'], ...)` (0.72) feeds `createScoutingRecord`; the noisy observation values feed `pestTreatmentDecision`, whose `treat`/`economicThreshold` are persisted on the field scouting record via `toScoutingObservationState`. This is an intervention decision, not a string. | source-verified |
| Spray threshold consumer | `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` (per `lat.md/precision-agronomy.md#Scouting`) | A fresh matching weed/pest scouting read is required before a spray; the gauge-shaped read therefore gates a real field action. | source-verified (docs + handler reference) |
| Pest epidemiology read | `field-work.ts#pestEpidemiologyAdvice` noise block (`:841-887`) | `scoutingSensorMultiplier(infoNetwork?.sensors, 'pest', ...)` (0.72 via `field_sensor`) scales the observed weeds/insects/disease/quality values used for treatment advice. | source-verified |
| Irrigation decision | `crop-animal-expansion.ts#schedule_irrigation` (`:295-339`) → `sensor-irrigation.ts#sensorIrrigationAdvice` (`:239-268`) → `#moistureNoiseMultiplier` (`:189-236`) | The gauge's public mirror (`soil_moisture`, baseline from `publishedSensorNoiseMultiplier`) narrows `errorMm`, changes `advisedMm`, and that millimetre value is passed to `createIrrigateWorkOrder` through `assertIrrigationOrderGates` (water rights, setbacks, pump state). | source-verified |
| Strip-trial precision | `info-economy.ts#run_strip_trial` (`:980-1004`, `:1052`) | `sensorNoiseMultiplier(['field_sensor'])` feeds `createStripTrialRecord`; `stripTrialEstimate` and the year-end `stripTrialVarietyDecision` consume that precision into a published winning variety. | source-verified |
| Weather truth excluded | `info-sensors.ts#weatherSensorMultiplier` (`:252-257`); `info-advice.ts:545-564` | Advice weather topics use `weather_station` only; the gauge (`field_sensor`/`soil_moisture`) does not sharpen weather or forecast truth. | source-verified |
| Hidden truth withheld | `scouting.ts#scoutingObservation`; `sensor-irrigation.ts#sensorIrrigationAdvice`; `observe.ts#ADVISORY_PROJECTION_BASIS` (`:889`, `:4124`) | Reports expose noisy values and bands; exact soil moisture and rainfall draws are never published; info reads carry `settlementInput: false`. | source-verified |
| Registration / availability | `registry.ts#TOOL_REGISTRY` (`:844`), `#availableToolsForState` (`:1054`) | `scout_field_visit` order 81 (observe, `'*'`), `schedule_irrigation` (field_work, `'M/A/E'`), `run_strip_trial` order 82 — each one entry, provider-visible. | source-verified |
| Scheduler / Night | `crop-animal-expansion.ts:325-333` books a real work order; Night drift/recalibration (stage 3) changes the irrigation curve. | The advised millimetres reach the scheduler and settle through irrigation, not a preview. | source-verified |
| Observation / alert | `scout_field_visit` returns `record`, `sensorMultiplier`, `subscriptionMultiplier` (`:779-784`); `get_scouting_history` (`:789-860`) | Agent can see the paid band and the decision output. | source-verified |
| Ledger / NAV | Scouting and trials post their own fees (`:759`, `:1027`); irrigation settles water/energy through existing work-order paths. | No separate gauge-induced money mutation. | source-verified |

## Evidence / gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | All four consumer tools are single, correctly phased, provider-visible entries. |
| Reachable | Pass | Field existence, cash, hours, irrigation gates and catalog checks precede mutation. |
| Executed | Pass | Handlers really pass 0.72 into `createScoutingRecord`, `sensorIrrigationAdvice`, `createStripTrialRecord`. |
| Effective | Pass | `treat`, `advisedMm` and strip-trial variety decision are persisted consequences of the reading. |
| Observable / recoverable | Pass | `record`, multipliers, `advice`, `estimate` and history are returned; enabling tools and result codes are explicit. |
| Settled / durable | Pass | Decisions reach work orders/settlement; the gauge itself never mints value. |
| Repeatable / economical | Technical pass; economics not established | Deterministic seeded draws; no 365-day viability run (F-07). |
