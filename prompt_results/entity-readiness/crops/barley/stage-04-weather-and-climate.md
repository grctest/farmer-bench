# Stage 4 — Weather and climate: good and bad

## Scope

GDD basis 4/28 °C and 1,100 °C-days; 4 °C soil-temperature gate; crusting
(`CRUSTING_EMERGENCE`, `crustingEmergenceLossFraction`, `crustingStandFactor`,
`replantTriggered`, `replantEconomics`); waterlogging; ET deficit
(`WATER_STRESS_KY`/`waterStressFactor`); flowering heat
(`FLOWERING_HEAT_RULES`, `floweringHeatYieldFactor`); hail; humidity/leaf-wetness
→ Fusarium/DON; `predictedFloweringDayFor`; °F→°C conversion (×1.8, never ±32).

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | pass | `get_weather_forecast`, `get_field_status` (`weatherOutlook`, `explain.drydown`, `explain.donRiskPct`), `get_extreme_outlook`, `get_climate`. |
| Reachable | pass | Forecast requires target day 1–365 and horizon 0–7; all-phase reads. |
| Executed | pass | `agronomy.ts` uses `dailyWeather`/`weatherForField`; `effectiveGddForDay`; `crop-kill-gates.ts#evaluateCropKillGates` uses `floweringHeatYieldFactor`; `crop-zones.ts` applies crusting/replant; `crop-completion-harvest.ts` computes `diseasePressure` from persisted `stand.leafWetnessHours` vs `PEST_PROFILES['fusarium_head_blight'].leafWetnessThresholdHours` and sets `donRiskPct`/`fusariumRejected` for barley. |
| Effective | pass (except F-02) | Flowering heat and crusting reduce stand/yield; leaf wetness drives DON and a hard Fusarium rejection to feed; ET deficit reduces yield through `WATER_STRESS_KY`; hail uses `hailDamageForField`. Harvest germination does not drop from harvest weather (F-02). |
| Observable | pass | `waterStressKyDiagnostics` published via `observe-alerts.ts`, `observe-views.ts`, `observability.ts`; `predictedFloweringDayFor` published (advisory, calibrated 12 GDD/day or weather series); DON risk published. |
| Settled / durable | pass | Weather is deterministic from seed; `stand.infectionPressure` and `leafWetnessHours` persist into harvest; `donRiskPct` persisted on the lot. |
| Repeatable / economical | not probed | No fixed-seed run. |

## Loop trace

| Link | Source |
|---|---|
| Tool / action | `get_weather_forecast`, `get_field_status`, `get_climate`, `get_extreme_outlook` |
| Schema | forecast target day/horizon; field `weatherOutlook`, `explain.drydown`, `explain.donRiskPct` |
| Registration | `tools/registry/observability.ts`, `advanced-systems.ts`, `events.ts` |
| Availability | forecast horizon 0–7 and day 1–365; climate phase `*` |
| Handler | pure reads; `weatherForStateRead`/`weatherForField` share state seed |
| Engine mutation | none for reads; agronomy tick advances stand GDD/quality from weather |
| Scheduler / Night | `runNightAutomations`, `work-windows.ts#advanceWorkWindowNight` |
| Persisted state | `stand.gddAccrued`, `stand.infectionPressure`, `stand.leafWetnessHours`, `stand.predictedFloweringDay` |
| Observation / alerts | flowering-heat alert (`observe-alerts.ts` ~1608), work-window alerts, drydown forecast |
| Ledger / NAV | none for weather itself; losses priced at harvest |
| Evidence | `source-verified` |

## Checks and outcomes

- GDD is Celsius (`gddForDay`, base 4, upper 28), 1,100 °C-days; no
  vernalization (`barley.json` `vernalization_included: false`); the 4 °C
  `PLANTING_SLOPES.barley.minSoilTempC` gate is colder than corn (10 °C).
- Crusting: `CRUSTING_EMERGENCE` thresholds (rain within 48 h on affected
  soils) drive `crustingEmergenceLossFraction`; `replantTriggered` /
  `replantEconomics` live in `crop-zones.ts` (line ~2045) for replant advice.
- Water: `WATER_STRESS_KY.small_grain = { overall: 1.0, boot_anthesis: 1.3 }`,
  consumed by `etDeficitYieldFactor`; `waterStressFactor` is a labelled
  advisory helper. `waterStressKyDiagnostics` is now called from observation/view/tool
  paths (prior finding resolved).
- Flowering heat: barley maps to the `small_grain` rule (threshold 32 °C,
  4%/hot-day, kill 36 °C), `floweringHeatGroup('barley')` → `small_grain`.
- Fusarium/DON: `diseasePressure = infectionPressure × wetnessShare` where
  `wetnessShare = leafWetnessHours / threshold`; `donRiskPct = round(pressure×100)`
  and a `sample` timing grade sets `fusariumRejected` (forces feed, capped 0.7
  factor). This is a real gate, not a notice.
- `predictedFloweringDayFor` is published but advisory (fixed calibrated rate or
  weather series); it does not book work orders.

## Findings

- F-02 (High): wet/late harvest weather does not lower harvest germination;
  the germination gate reads the planted seed lot instead.
- `weatherYearFor` has no `src/` caller (exported only); not a barley loop break.
