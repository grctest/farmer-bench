# Stage 4 — Weather and climate: good and bad

**Stage verdict: Partially functional.** GDD is canonical Celsius with a ×1.8-only
Fahrenheit conversion; crusting, waterlogging, ET-deficit, heat and frost all have live
callers. The published flowering forecast is generic, and the soil-temperature gate
value for sugar beets drifts from the advertised 4 °C.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate(s) |
|---|---|---|---|
| GDD canonical Celsius, ×1.8 no ±32 | `src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `#fahrenheitDaysToCelsiusDays`; `src/farmbench/catalog/crops.ts#assertCanonicalGddUnits:54` | source-verified | Exposed/Effective |
| GDD basis 4.4/30, 1,550 target | `sugar_beet.json:4-10`; `phenology.ts#gddForDay:254` | source-verified | Effective |
| Crusting emergence loss | `src/farmbench/engine/timing-curves.ts#CRUSTING_EMERGENCE:353`, `#crustingEmergenceLossFraction:363` called `crop-zones.ts:1287` and `observability.ts:1325`; `crustingStandFactor` **no callers** | source-verified | Effective / dead helper |
| Waterlogging / root rot | `crop-zones.ts` DROWN_WFPS path; soil WFPS `soil.ts#waterFilledPoreSpace` | source-verified | Effective |
| ET-deficit yield | `src/farmbench/engine/yield.ts#WATER_STRESS_KY:195` (`sugar_beet overall 1.0`), `#etDeficitYieldFactor:262`, `agronomy.ts:122-138` | source-verified | Effective |
| Heat / flowering | `timing-curves.ts#floweringHeatFactor`, `#FLOWERING_HEAT_RULES` (corn/soy/small grain only) | source-verified | Partial |
| Frost before harvest end | `src/farmbench/engine/weather.ts#frostHarvestGate:1203` + `FROST_TENDER_CROPS:46-51` (includes `sugar_beet`) | source-verified | Effective |
| Soil-temp gate value | `timing-curves.ts#PLANTING_SLOPES.sugar_beet.minSoilTempC = 5` (`:91-98`); calibrated gate excludes sugar beet (`calibratedPlantingCropForCrop:304-312`) | source-verified | Effective (drift) |
| Flowering date published | `src/farmbench/engine/phenology.ts#predictedFloweringDayFor:13`, in `CropStand` `:227` and `get_field_status` `observability.ts:303` | source-verified | Observable |

## Full trace

- **Public tool / action + schema**: `get_field_status` (`observe`, `*`) exposes `soilTempC`, `predictedFloweringDay`, `waterStressKyStage`, `etDeficitFactor`, `crustLossPct`, `hailDamagePct`, `frostDamagePct`, `rainMmLast48h` (`observability.ts:255-305`); `get_forecast`/`get_climate` read-only tools in `observability.ts` / `advanced-systems.ts`.
- **Registration / availability predicate**: weather read tools phase `*`; no domain gate; single registration.
- **Handler**: `getFieldStatus.invoke` projects seeded weather-derived stand fields; the frost gate runs in `createHarvestWorkOrder` (`registry-work-order-harvest.ts:248-273`) using `dailyWeather(seed, day).tMinC` fallback.
- **Engine mutation**: GDD advance in `agronomy.ts`/`phenology.ts#advanceStandDayWithClimate`; crust loss into `stand.crustLossPct`; frost quality risk into harvest `effectData.frostQualityRisk` (`registry-work-order-harvest.ts:271`).
- **Scheduler / Night caller**: `createAgronomySystem` runs the per-tick field pass; `weather.ts#createClimateSystem` is the single climate authority (`agronomy.ts` consumes persisted regime).
- **Persisted state + invariants**: `CropStand.gddAccrued`, `stage`, `predictedFlowingDay`, stress fields; `FieldState.rainMmLast48h`, `soil.temperatureC`; invariants bound stand quality/ sensitivities sum.
- **Observation / alert**: `observe.ts#buildObservation` uses `environmentalReadinessAlerts`; `get_field_status` publishes predictions.
- **Ledger / NAV settlement**: weather losses flow into yield → lot value → sale cash (stages 9–10).
- **Evidence class**: source-verified.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass |  |
| Reachable | Pass | Weather is seeded and always present. |
| Executed | Pass | Crusting, frost, ET deficit all have live callers (SV). |
| Effective | **Partial** | 5 °C gate vs advertised 4 °C; flowering-heat rules don't cover sugar beets; frost gate uses today's weather not forward forecast (SB-06/SB-07). |
| Observable/recoverable | Partial | Stress fields visible; no forward-frost decision aid beyond today's `tMinC`. |
| Settled/durable | Pass | Weather effects persist into stand/lot state. |
| Repeatable/economical | Pass | Seed-addressed streams; no crop-specific probe. |

Findings: **SB-06** (soil-temp gate/replant), **SB-07** (forecast frost + calendar window), **SB-08** (`crustingStandFactor` dead helper).
