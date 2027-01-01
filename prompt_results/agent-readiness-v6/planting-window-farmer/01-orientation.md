# 1. Orientation

**Scope:** `get_field_status` (`*`), `get_field_microclimate` (`*`), `get_weather_forecast` (`*`),
`get_crop_guide` (`*`), `get_replant_advice` (`*`) — confirm GDD, soil temperature, predicted
flowering, local frost/rain, optimum windows and replant feasibility are observable before the
deadline.

**Evidence baseline:** `source-verified`; seed none; ruleset `realism_v1`; opening canonical
`createOpeningState`; horizon 365 days. No dispatcher probe.

## Evidence matrix

| Check | Exact symbol / tool | Evidence class | Result |
|---|---|---|---|
| Each read tool is registered once, phase `*`, provider-visible | `observabilityToolEntries`, `observeToolEntries`, `TOOL_REGISTRY`, `providerVisibleTools`, `isAgentAdmitted` | source-verified | Pass — one entry each, phase `*`, no `available`/`prerequisite` gate |
| Soil temperature + moisture on field read | `get_field_status` (`field.soil.temperatureC`, `soilWaterMm`, `soil`) | source-verified | Pass |
| GDD read | `get_field_status` `gddAccrued`; `get_crop_guide` `gddTarget` / stage targets; `get_replant_advice` target | source-verified | Pass |
| Predicted flowering | `get_field_status` `predictedFloweringDay` + advisory `floweringProjection` | source-verified | Pass (advisory, not a forecast — documented) |
| Frost / rain exposure | `get_field_status` `frostRisk`, `frostEscapeMarginDays`, `predictedMaturityDay`; `get_field_microclimate` `localWeather` + `rainMmLast24h/48h`; `get_weather_forecast` `days` 1..7 | source-verified | Pass |
| Optimum planting windows | `get_crop_guide` `windowRunDays` (`planting`/`optimal`/`harvest`) from catalog | source-verified | Pass |
| Replant feasibility | `get_replant_advice` `replantFeasible`, `replantRecommended`, `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `crustLossPct` | source-verified | Pass, with Low defect F28-A (caller `crop_id` override) |
| Identical GDD/heat state reaches observation + settlement | `dailyQualityProduct` / `seasonQualityIndex` → `cumulativeQuality` | source-verified | Pass |
| Deadline before the deadline | `plantingWindowDeadlines` surfaced via `get_upcoming_obligations.planningDeadlines`; `crop:replant:*` alerts in `buildObservation` | source-verified | Pass (deadline lives on `get_upcoming_obligations`, not `get_observation`) |

## Complete trace

### Public tool surface

| Tool | Order / domain / phase | Schema | Handler symbol | Availability |
|---|---|---|---|---|
| `get_field_status` | 1.5 / observe / `*` | generated read schema: `field_id`, `field_ids`, `include_zones`, `zone_id`, cursor/limit (closed) | `observability.ts#getFieldStatus` | always; no `available`/`prerequisite` |
| `get_field_microclimate` | 1.9 / observe / `*` | `field_id` | `observability.ts#getFieldMicroclimate` | always |
| `get_weather_forecast` | 5 / observe / `*` | `days` (integer 1..7) + read narrowing | `observe.ts#getWeatherForecast` | always |
| `get_crop_guide` | 7.5 / observe / `*` | `crop` / `crop_id` | `observability.ts#getCropGuide` | always |
| `get_replant_advice` | 1.95 / observe / `*` | closed schema: `field_id`, `crop_id`, `planting_day`, plus read narrowing; `additionalProperties:false` | `observability.ts#getReplantAdvice` | always |

All five are `readOnly` in their handlers, phase `'*'` (`isToolAvailableInPhase`), admitted by
`isAgentAdmitted` (no `placeholder`), and require no domain (`hasDomain` not invoked).

### Engine + observation

- `get_field_status` reads `field.soil.temperatureC`, `field.gddAccrued`, `field.cropStand` (stage,
  `predictedFloweringDay`, `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `crustLossPct`,
  `replantRecommended`, `hailDamagePct`, `frostDamagePct`, `floweringHotDays`) and computes
  `frostEscapeProjectionFor({plantingDay, gddTarget, frostDay: runDayFromJanDayOfYear(DEFAULT_FROST_DAY), frostPocketOffsetC, mature})`.
- `get_field_microclimate` resolves `fieldWeatherProfileForField` + `weatherForField` and reports
  `localWeather.tMinC/tMaxC/precipMm/windMs` against the regional signal plus `assessWorkWindow`.
- `get_weather_forecast` calls `forecastWeatherWithConfidence(seed, targetDay, horizonDays, clock.day)`
  (bounded 1..7 days, never crosses the year boundary on day 365).
- `get_crop_guide` publishes `windowRunDays` via `cropCalendarWindow` (March-based run days), `gddTarget`
  and stage GDD targets, and `toMaturityGDays`.
- `get_replant_advice` computes:
  - `plantingDay` from the **persisted** `stand.plantingDay` (run day) converted once via
    `janDayOfYearFromRunDay`;
  - `trigger = replantTriggered(cropId, stand.emergedPlantsPerAcre, janDay)` where `cropId` falls back
    to `stand.cropId` but a caller `crop_id`/`cropId` overrides it (**F28-A**);
  - `crustLoss = crustingEmergenceLossFraction(stand.crustRain48hMm ?? 0, field.soil.texture)`;
  - `feasible = replantFeasibleForDay(state.clock.day, stand.gddTarget)` (shared
    `remainingSeasonGddForDay` path);
  - echoes caller `plantingDay` in `ignoredArgs`.

### Persisted state / invariants

- Field, stand and weather are persisted `FarmState`; reads are pure (no mutation returned).
- `assertStateInvariants` validates field/stand shapes on every tick and snapshot read.

### Observation / alert

- `buildObservation` publishes `crop:replant:<field>` / crust / thin-stand alerts with
  `enablingTool: 'get_replant_advice'` (`observe-alerts.ts:1557-1590`) and the canola crust deadline
  alert via `canolaCrustAlertDeadlineRunDay()` (`observe-alerts.ts:1776+`).
- `plantingWindowDeadlines` (kind `planting_window`) are returned by
  `get_upcoming_obligations.planningDeadlines` with `enablingTool: 'plant_field'`.

### Ledger / NAV

Read-only; no ledger posting, no NAV change.

## Stage verdict

**Functional in source**, with open Low defect **F28-A** (`get_replant_advice` caller crop override).
The five orientation tools expose the timing inputs the persona needs before the deadline. Runtime
behaviour was not re-probed.

## Implementation note (2026-12-31)

F28-A is fixed: `getReplantAdvice` sources the crop only from `stand.cropId`; caller `crop`/`cropId`/`crop_id` and `plantingDay`/`planting_day` are echoed in `ignoredArgs` and never drive the trigger or reported crop. See `findings-and-fixes.md#implementation-status-2026-12-31`.
