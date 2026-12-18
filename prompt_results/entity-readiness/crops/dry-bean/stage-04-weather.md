# Stage 4 — Weather and climate: good and bad

**Result: fully functional.** Evidence class: source-verified (static).

## Gate assessment

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | `get_field_status`, alerts and `get_crop_guide` publish weather, stress and flowering projections. |
| Reachable | pass | Generated daily weather is global state; no unlock. |
| Executed | pass | GDD, soil-temp, crusting, heat, water and disease helpers all have live callers. |
| Effective | pass | Yield factors and grade/settlement consume them. |
| Observable/recoverable | pass | Advisory labels distinguish live curves from legacy helpers; enabling tools emitted. |
| Settled/durable | pass | Weather draws are seeded/replayable; stress effects persist in stand quality. |
| Repeatable/economical | pass (source) | Same seed reproduces the season; guard paths fail safely. |

## Complete trace

| Attribute | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `get_field_status`, `get_crop_guide`, observation/alerts | `observability.ts:498,1674` | source-verified |
| Registration/availability | read-only `observe` tools, phase `*` | `tools/registry.ts:1054–1088` | source-verified |
| Handler | weather views call `dailyWeather`, `calibratedFieldDrydownRate`, `predictedFloweringDayFor` | `observe-views.ts:3041`; `phenology.ts:22,467` | source-verified |
| Engine mutation | stand GDD/quality advance via `advanceCropStandTick`; yield factors scale potential | `phenology.ts:700`; `yield.ts#WATER_STRESS_KY:199,214` | source-verified |
| Scheduler/Night caller | daily GDD/weather systems in the tick system chain | `engine/tick.ts:83–119`; `engine/weather.ts#dailyWeather` | source-verified |
| Persisted state/invariants | stand GDD, stress, leaf wetness persist; invariants asserted per tick | `invariants.ts:127`; `tick.ts:109–117` | source-verified |
| Observation/alert | `soilTempC`, `leafWetnessHours`, `infectionPressure`, `floweringHotDays`, `predictedFloweringDay`, water/N stress, rain/hail | `observability.ts:589–713`; `observe-alerts.ts:1349,1627–1631` | source-verified |
| Ledger/NAV settlement | realised yield/grade (not weather labels) set lot value | `market-sale-paths.ts#settledLotPriceCents:476` | source-verified |
| Exact symbols | `WATER_STRESS_KY`, `waterStressFactor`, `CRUSTING_EMERGENCE`, `crustingEmergenceLossFraction`, `crustingStandFactor`, `replantTriggered`, `replantEconomics`, `FLOWERING_HEAT_RULES`, `floweringHeatYieldFactor`, `predictedFloweringDayFor` | `yield.ts:96,199`; `timing-curves.ts:440,450,236,559,891,585,678`; `phenology.ts:22` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| GDD 10/30 °C, 1,100 to maturity, no vernalization | `dry_bean.json:4–10`; `crop-zones.ts:146,165`; `phenology.ts#stageForStandGdd:650` | source-verified | pass |
| Soil-temperature gate 10 °C; Fahrenheit input scaled ×1.8 not ±32 | `timing-curves.ts#soilTemperatureGate:214`; `PLANTING_SLOPES.dry_bean:119` | source-verified | pass |
| Post-plant crusting → stand loss → replant economics | `timing-curves.ts#crustingEmergenceLossFraction:450`, `#crustingStandFactor:236` (deprecated advisory alias delegating to the calibrated curve), `#replantTriggered:559`, `#replantEconomics:891` | source-verified | pass |
| Dryland ET deficit via `WATER_STRESS_KY` (dry_bean 0.9 overall / 1.15 pod set) | `yield.ts:199–214,238,285,303`; `agronomy.ts#waterStressKyDiagnostics` | source-verified | pass |
| Flowering heat and hail/frost gates | `timing-curves.ts#floweringHeatYieldFactor:678`, `#FLOWERING_HEAT_RULES:585`; `crop-kill-gates.ts:166`; `observability.ts:706–712` | source-verified | pass |
| Leaf wetness / humidity reaches a real Sclerotinia spray-and-grade gate | `pests.ts#cropSprayWindowAlert`, `#PEST_PROFILES.dry_bean_sclerotinia:492`; `crop-completion-harvest.ts:317–351` | source-verified | pass |
| Predicted flowering date published for planning | `phenology.ts#predictedFloweringDayFor:22`; `observability.ts:713–722` | source-verified | pass |

## Findings / resolved
No open findings at this stage. Advisory labels (`waterStressFactor`, `crustingStandFactor`) are explicitly documented as delegates/aliases, not dead capabilities; the earlier advisory-only water-stress lead is resolved.
