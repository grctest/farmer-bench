# Stage 4 — Weather and climate: good and bad

**Verdict: Partially functional.** GDD in Celsius with ×1.8 scaling, crusting, water/ET stress, flowering heat, hail/frost and wet-heading Fusarium pressure all reach barley outcomes. The calibrated spring-grain soil gate is 3 °C versus the canonical/catalog 4 °C (B-10). No runtime probe.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| GDD base 4 °C/upper 28 °C/1100, no vernalization | `barley.json:4-10`; `assertCanonicalGddUnits` `catalog/crops.ts:54-84` | source-verified | Effective |
| °F input scaled ×1.8, never ±32 | `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `#fahrenheitDaysToCelsiusDays`; `lat.md/core-primitives.md:23` | source-verified | Effective |
| `gddForDay`, `effectiveGddForDay`, `photoperiodFactor` | `phenology.ts:254,709,665`; live in `agronomy.ts:551-562` | source-verified | Executed |
| Crusting `CRUSTING_EMERGENCE`/loss/stand | `timing-curves.ts:353-390,194`; live `crop-zones.ts:1286-1304` | source-verified | Executed/Observable |
| Replant trigger | `REPLANT_TRIGGERS` corn/soy only (`timing-curves.ts:397-408`) | source-verified | Gap (B-07) |
| `WATER_STRESS_KY`/`waterStressFactor` | `yield.ts:89-103,190-199,253`; `etDeficitYieldFactor` | source-verified | Effective |
| `FLOWERING_HEAT_RULES`, `floweringHeatYieldFactor` | `timing-curves.ts:451-494`; live `agronomy.ts:1116-1131` via `floweringHeatGroup` (`crop-zones.ts:1192-1215`) | source-verified | Executed/Effective |
| Humidity/leaf-wetness → disease | `leafWetnessHours` `crop-zones.ts:1315-1324`; `stand.infectionPressure`; barley uses `fusariumTimingAdjustment` `crop-completion.ts:1049-1058` | source-verified | Effective (grade shadowed — B-02) |
| `predictedFloweringDayFor` | `phenology.ts:13-33,227,363`; published `get_field_status:303` | source-verified | Observable |
| Soil-temp gate 4 °C canonical vs 3 °C calibrated | `timing-curves.ts:81` vs `:296-301` | source-verified | Gap (B-10) |

## Full trace

- **Public tool/action + exact schema.** `get_forecast`/`get_climate`/`get_field_status` (observe domain, `phase: '*'`); `get_field_status` exposes `leafWetnessHours`, `infectionPressure`, `hailDamagePct`, `frostDamagePct`, `floweringHotDays`, `predictedFloweringDay`, `waterStressKyStage`, `etDeficitFactor`, 24/48h rain (`tools/registry/observability.ts:273-305`). `manage_work_windows` exposes spray/harvest weather status.
- **Registration/availability predicate.** Observe tools are `phase: '*'`, no state predicate (`registry.ts:498-517`); weather-driven work-order gates are evaluated at activation (`registry-work-order-activation.ts`) not hidden state.
- **Handler.** `get_field_status.invoke` maps weather telemetry into the field row (`:222-362`); `dailyWeather`/`fieldWeather` seed the day; agronomy computes GDD, heat, crusting, leaf wetness and stresses in the night/day tick.
- **Engine mutation.** `advanceStandDayWithClimate` updates `gddAccrued`, stage, cumulative quality; `crustingEmergenceLossFraction` lowers emerged plants and `crustingStandFactor`; `floweringHeatYieldFactor` multiplies `floweringHeatFactor` into yield; `waterStressFactor`/`etDeficitYieldFactor` reduce biological yield; `fusariumTimingAdjustment` sets `diseaseFactor`/`diseaseGrade`.
- **Scheduler/Night caller.** `createAgronomySystem` tick (`agronomy.ts`), `runNightDomainPasses` (`labor-system.ts`), `runTick` (`tick.ts:80-103`); weather/crop systems run in `CANONICAL_SYSTEM_ORDER` (`:26-45`).
- **Persisted state + invariants.** `cropStand` GDD/stage/quality/telemetry fields persist on `FieldState`; `rainMmLast24h`/`rainMmLast48h`, `leafWetnessHours`, `infectionPressure` persist; `assertStateInvariants` checks crop-stand quality ledger and sensitivities.
- **Observation/alert.** `get_field_status` publishes the named risks before heading; `workWindowAlerts`, frost/hail notices; deadline for fungicide inferred from `predictedFloweringDay` (no dedicated malting fungicide deadline tool — carried as advisory).
- **Ledger/NAV settlement.** Weather factors feed `biologicalYieldPerAcre` → lot value → sale cash; `diseaseFactor` multiplies settled value factor (`crop-completion.ts:1138-1147`); structure/soil weather damage priced in `environmentalQualityBreakdown` (`scoring.ts`).
- **Exact source symbols.** `timing-curves.ts#PLANTING_SLOPES:34`, `#CRUSTING_EMERGENCE:353`, `#REPLANT_TRIGGERS:397`, `#FLOWERING_HEAT_RULES:451`, `#floweringHeatYieldFactor:476`; `phenology.ts#gddForDay:254`, `#predictedFloweringDayFor:13`; `yield.ts#WATER_STRESS_KY:190`, `#waterStressFactor:89`; `agronomy.ts:1116-1131`; `crop-zones.ts#floweringHeatGroup:1192`.
- **Evidence class.** `source-verified`. `runtime-probed`: none.

## Gaps carried forward

B-02 (Fusarium/DON cannot reject malting grade/premium), B-07 (no barley replant trigger), B-10 (3 °C vs 4 °C gate). Fix and scenarios in [findings-and-fixes.md](findings-and-fixes.md).
