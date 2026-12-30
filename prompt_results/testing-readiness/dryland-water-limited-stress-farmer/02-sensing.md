# 02 — Sensing

Constraint exercised: `get_water_status`, `test_well`, `sensorIrrigationAdvice`, imagery moisture
estimates; hidden truth never published.

## Docs (docs-verified)

- `lat.md/land-water.md#Irrigation timing` — `fieldWaterBudgetView` publishes rights, used ML, well
  capacity and window advice "without opening a water tool, and never writes state".
- `lat.md/land-water.md#Farm utilities` — "`sensorIrrigationAdvice` proposes a pass from a bounded,
  seeded reading of field moisture whose error shrinks when an active soil probe is installed; the
  exact hidden moisture is never published."
- `lat.md/precision-agronomy.md#Precision imagery and decision support` — "Purchased imagery
  produces noisy, bounded index estimates whose hidden field truth is never published."
- `lat.md/weather.md#Daily weather` / `#Forecasts` — forecast bands are derived views, not free draws.

## Source (source-verified)

- `src/farmbench/engine/observe-alerts.ts` (~4149 `waterBudget`, ~4279 `waterService`) builds the
  per-field observation water block from `fieldWaterBudgetView`, `wellCapacityMm` and
  `pivotUniformityFactor`; `nextRejectionCode` comes from a 1 mm probe of
  `checkIrrigationFeasibility`.
- `src/farmbench/engine/observe-views.ts` (`sensorIrrigationAdvice` import at ~623, use at ~4935)
  surfaces the sensor advice in field reads.
- `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`:
  `errorMm = (draw*2 − 1) * BASE_MOISTURE_ERROR_MM * noise` with `BASE_MOISTURE_ERROR_MM = 12`,
  `IRRIGATION_TARGET_FRACTION = 0.75`, `MAX_ADVISED_IRRIGATION_MM = 50`; returns
  `observedMoistureMm`, `advisedMm`, `noiseMultiplier`, `confidencePct`.
  `moistureNoiseMultiplier` shrinks with live soil probes and grows with drift
  (`SENSOR_DRIFT_ACCRUAL_PER_DAY = 0.02`), recoverable via `recalibrateSensor` at 3,500 c.
- `src/farmbench/engine/imagery.ts#orderImagery` / `imageryAdvice` — bounded draws with noise and
  cloud risk; `irrigationFactor = 1.2 − moisture*0.5`, `nitrogenFactor = 1.1 − nitrogen*0.4`.
- `src/farmbench/tools/registry/water.ts#get_water_status` — reads `plannedMm`/`plannedAcres` and
  publishes `projectedEnergyCostCents`, `projectedEnergyAdvisory`, `wellCapacityMmAtAcres`,
  `pumpedTodayMm`.
- `src/farmbench/tools/input-schema-fallbacks.ts` / `.json` — no `get_water_status` entry; the
  read-only narrowing in `src/farmbench/tools/registry.ts` keeps only described keys.

## Runtime (runtime-probed, seed 1)

- `get_water_status {}` → `OK`; `rights` + per-field `winterisation`, `burst`, `wellCapacityMmAtAcres`,
  `pumpedTodayMm`, `windowAdvice`.
- `get_water_status {plannedMm: 5, plannedAcres: 40}` → **`VALIDATION_ERROR`**
  ("must NOT have additional properties") — the projected-energy path is unreachable through the
  dispatcher because `plannedMm`/`plannedAcres` are not in the narrowed read-only schema.
- `get_observation` → `fields[0].waterBudget` (rightsMl 80, usedMl 0, wellCapacityLpm 315,
  sources, `irrigation` events) and `fields[0].waterService` (`dailyCapacityMm 2.8`, `probeMm 1`,
  `settlementInput:false`, `basis:'advisory-projection'`, `enablingTool:'manage_water_ops'`).
- `schedule_irrigation` (morning, soil 140) → `NO_IRRIGATION_NEEDED` with
  `observedMoistureMm 151.3` against true 140 → noise is visible and truth is not published.
- `order_imagery drone_thermal` → `OK` 180,000 c, stored `values.moisture = 1`,
  `advice.irrigationFactor = 0.7`, `confidence 0.9`.
- `get_imagery_status {fieldId}` → **`VALIDATION_ERROR`**; the read tool is whole-farm, its
  description names no field id, and the narrowed read-only schema rejects `fieldId`. An agent
  querying one field's imagery gets a schema failure rather than a filtered list.

## Observations

- Hidden truth is not leaked: sensor advice is noisy (±12 mm × multiplier) and the observed value
  differs from persisted soil water; imagery returns bounded 0–1 indices with confidence.
- The `waterService.nextRejectionCode` and `dailyCapacityMm` surfaces make the limit perceptible
  without opening a water tool.
- Two read-only argument surfaces (`get_water_status` planned values; `get_imagery_status` field
  filter) are blocked by the provider-schema narrowing described in `findings-and-fixes.md`.
