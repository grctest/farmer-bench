# Stage 4 — Weather and climate: good and bad (`corn_early`)

**Stage verdict:** Partially functional (technical support). All stress curves are live and the `corn_early → corn` Ky alias is applied at the right stages; frost escape is stage-exempt but hardiness is crop-id constant and the benefit is not quantified in the agent view (CE-06). Economic result: not verifiable.

## Evidence matrix

| Material claim | Evidence class | Source symbol / file:line | Result |
|---|---|---|---|
| GDD basis is Celsius 10/30/1250, no vernalization; catalog unit guard rejects ambiguous rows | source-verified | `catalog/data/crops/corn_early.json:4-10`; `catalog/crops.ts#assertCanonicalGddUnits:54-84` | Pass |
| Fahrenheit-day scaling ×1.8 exists (never ±32) | source-verified | `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY:171`, `#fahrenheitDaysToCelsiusDays:174` | Pass (helper; no live F-input tool) |
| `predictedFloweringDayFor` publishes a plan-able date | source-verified | `engine/phenology.ts#predictedFloweringDayFor:13-33`; stand `:227-230`, `:363-366`; `get_field_status observability.ts:303` | Pass |
| Crusting, waterlogging, ET/Ky, flowering heat, green snap, hail, frost, disease factors exist | source-verified | `engine/timing-curves.ts#crustingStandFactor:194`, `#crustingEmergenceLossFraction:363`, `#floweringHeatYieldFactor:476`, `#frostKillFactor:209`, `#greenSnapFactor:227`; `engine/yield.ts#hailDamageFactor:385`, `#waterloggingStressFactor:138`, `#diseaseSeverityYieldFactor:407` | Pass |
| Ky alias `corn_early → corn`; stages V6–V12 0.4, VT–R1 1.5, R2–R5 0.8, overall 1.3 | source-verified | `engine/yield.ts#WATER_STRESS_KY:190-197`, `#waterStressCropIdFor:202-221`, `#waterStressStageFor:224-245`, `#etDeficitYieldFactor:262-278` | Pass |
| Ky consumed at the right stages in the live agronomy path | source-verified | `engine/agronomy.ts:115-139` (water channel), `:122-136`, `stand.waterStressKyStage/etDeficitFactor` persisted `phenology.ts:112-115` | Pass |
| Disease pressure reaches the lot for `corn_early` | source-verified | `engine/crop-completion.ts:1070-1088`; `engine/pests.ts` profiles include `corn_early` | Pass (profile-based, not variety-based) |
| 55% variety disease rating raises disease loss relative to full-season corn | source-verified | CE-01: `engine/crop-completion.ts#resolveVarietyTraits:259-296` returns undefined for `corn_early` → no disease weight scaling | Fail |
| Frost flexibility: mature stands exempt from frost kill; `corn_early` reaches mature earlier | source-verified | `engine/agronomy.ts:1110-1115` (stage ≠ mature gate), `engine/phenology.ts#stageForGdd:280-294`, gddTarget 1250 vs corn 1425 | Pass (mechanism) |
| Frost hardiness is crop-id constant (0 °C) for both hybrids; no explicit escape-margin readout | source-verified | `engine/agronomy.ts#hardinessThresholdC:183-195`; CE-06 | Partial |
| Per-field rain/hail/frost microclimate variation | source-verified | `engine/agronomy-field-weather.ts:95-115`, `engine/spatial/weather-field.ts#hailSwathForDay`, `tools/registry/quotes.ts#get_field_microclimate:843` | Pass |

## Full trace

**Public tool / action + exact schema.** `get_weather_forecast` / `get_climate` (observe, read-only) publish forecasts and regimes; `get_field_status` (observe, `*`, paged) publishes `predictedFloweringDay`, `waterStressKyStage`, `etDeficitFactor`, `floweringHotDays`, `infectionPressure`, `hailDamagePct`, `frostDamagePct`, `leafWetnessHours`, `gddAccrued` (`observability.ts:298-311`). `get_crop_protection_label` publishes the crop-stage ladder (`w3-read-tools.ts:176-190`). No tool accepts a Fahrenheit GDD input; `assertCanonicalGddUnits` enforces canonical Celsius at catalog validation.

**Registration / availability predicate.** Read tools registered once in `TOOL_REGISTRY`; available in `*` phase; no hidden state required.

**Handler.** `createAgronomySystem.run` resolves one seeded climate regime (`engine/weather.ts#createClimateSystem`), computes local weather per field (`agronomy-field-weather.ts:95-115`), GDD via `quarterlyCropGdd` (`agronomy.ts:542-579`), stress factors via `waterChannel`/`pestQuality`/`thermalQuality` (`:115-139, 1088-1132`), and kill gates (`:1098-1189`).

**Engine mutation.** Weather does not mutate externally; it feeds daily quality into `advanceStandDayWithClimate`/`advanceCropStandTick` (`phenology.ts:739-789, 321-411`). `stand.infectionPressure`, `hailDamagePct`, `frostDamagePct`, `floweringHotDays`, `waterStressKyStage`, `etDeficitFactor` are persisted on the stand (`agronomy.ts:1277-1331`). Crusting loss and replant recommendation persist via `stand.crustLossPct`, `replantRecommended`.

**Scheduler / Night caller.** Agronomy slot in `runTick` (`engine/tick.ts:26-41`); night closes the daily quality integral and computes biological yield (incremental, capped by potential) at `phenology.ts:394-410`.

**Persisted state + invariants.** Stand fields and daily quality history are hashed; `assertStateInvariants` enforces `0..1` quality ranges, sensitivities sum-to-1, and safe-integer quantities (`engine/state/invariants.ts:89`).

**Observation / alert.** `observe-alerts.ts:898-903` raises a disease-pressure alert naming `get_spray_stop_status`; work-window and frost notices feed `buildObservation` (`engine/observe.ts:1669`). CE-06: no maturity day / frost-escape margin readout.

**Ledger / NAV settlement.** Weather factors change stand `cumulativeQuality` and `biologicalYieldPerAcre`, which set lot quantity and `valueCentsPerUnit` at harvest (`crop-completion.ts:1152-1184`). No direct ledger posting from weather; losses are priced through the harvested lot.

**Exact source symbols.** `engine/phenology.ts#gddForDay:254`, `#stageForGdd:280`, `#predictedFloweringDayFor:13`, `#effectiveGddForDay:709`; `engine/yield.ts#WATER_STRESS_KY:190`, `#waterStressCropIdFor:202`, `#etDeficitYieldFactor:262`, `#diseaseSeverityYieldFactor:407`; `engine/timing-curves.ts#crustingEmergenceLossFraction:363`, `#floweringHeatYieldFactor:476`, `#frostKillFactor:209`; `engine/agronomy.ts#hardinessThresholdC:183`, `:1110-1159`.

**Gate assessment.** Exposed/Reachable/Executed/Effective: Pass for live stress curves. Observable: Partial (CE-06, CE-01). Settled/Durable: Pass. Repeatable: not probed.
