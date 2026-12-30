# 04 — Weather and climate: good and bad

**Scope:** GDD basis, soil-temperature gate, crusting/replant, waterlogging, ET-deficit Ky, flowering heat, green snap, hail, frost, disease and the frost-flexibility claim.

**Run identity:** seed 1, `standard`, default opening, `full`/`herd`, `baseline`, 365 days. Evidence: `source-verified` + `committed-artifact`; no runtime probe.

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | GDD basis 10/30 °C, 1,250 °C-days, no vernalization | pass (`corn_early.json`; `gddForDay`/`stageForGdd`) | committed-artifact + source-verified |
| Exposed | Soil-temperature gate 10 °C | pass (`PLANTING_SLOPES.corn_early.minSoilTempC`, `CALIBRATED_PLANTING_WINDOWS.corn_early.minSoilTempC`) | source-verified |
| Exposed | `predictedFloweringDayFor` published | pass (`phenology.ts:22`; `observe-views.ts`, `observability.ts`) | source-verified |
| Effective | Post-plant crusting | pass — `crustingEmergenceLossFraction` (`timing-curves.ts:450`) | source-verified |
| Effective | Replant on crusted stand | **fail** — no `REPLANT_TRIGGERS.corn_early` (F-01) | source-verified |
| Effective | Water-stress Ky aliased to corn | pass — `waterStressCropIdFor('corn_early')='corn'`; Ky overall 1.3, V6–V12 0.4, VT–R1 1.5, R2–R5 0.8 | source-verified |
| Effective | Flowering heat | pass — `FLOWERING_HEAT_RULES` (`timing-curves.ts:585`), `floweringHeatYieldFactor`; group `corn/VT_R1` | source-verified |
| Effective | Green snap at V8–V12 | pass — `greenSnapFactor` (`timing-curves.ts:269`) | source-verified |
| Effective | Hail | pass — `hailDamageFactor` (`yield.ts:442`) | source-verified |
| Effective | Frost | pass — `FROST_CROP_HARDINESS_C` lists `corn` and `corn_early` at +2 °C (`weather.ts:56`) | source-verified |
| Effective | Disease | pass — `diseaseSeverityYieldFactor` (`yield.ts:464`); variety disease 0.55 raises pest weight vs 0.60 (`crop-completion.ts:1080`) | source-verified |
| Observable | Frost-escape benefit visible | pass — `frostEscapeProjectionFor` exposed in `get_field_status`/observation | source-verified |

## End-to-end trace

1. **Thermal time:** `dailyWeather` supplies °C days; `gddForDay` accumulates Celsius GDD (base 10, upper 30) between the trafficable gate and the 10 °C soil gate; `stageForGdd` advances the stand.
2. **Frost escape:** `FROST_CROP_HARDINESS_C` is +2 °C for both `corn` and `corn_early`, so frost escape comes from the earlier GDD target, not a harder frost tolerance. A `corn_early_95rm` stand with a 1,150 GDD target matures earlier than `corn` (1,425), so an autumn frost event that grades/kills full-season corn can be escaped — and `frostEscapeProjectionFor` publishes the margin.
3. **Loss channels:** the agronomy pass computes crusting (`crustingEmergenceLossFraction`), water stress (`WATER_STRESS_KY` via `waterStressCropIdFor`), flowering heat (`FLOWERING_HEAT_RULES`/`floweringHeatYieldFactor`), green snap, hail, frost and disease (`diseaseSeverityYieldFactor`) into daily quality.
4. **Kill gates:** `evaluateCropKillGates` shares the same hardiness table and hail/drown/heat thresholds for whole-field and zoned stands.
5. **Observation:** `waterStressKyDiagnostics` and the frost-escape projection reach `get_field_status`/`buildObservation`.

## Stage verdict

**Partially functional.** Weather/stress channels are live and the frost-flexibility thesis is observable; the missing `corn_early` replant trigger means a cold, crusted hybrid stand cannot be replanted early (F-01 High). The 55% disease trait flows through variety-derived pest weight. No runtime probe was performed.
