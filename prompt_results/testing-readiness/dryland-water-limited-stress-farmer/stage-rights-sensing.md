# Stage: rights and sensing

Docs: `lat.md/land-water.md` (Water rights; Irrigation timing),
`lat.md/precision-agronomy.md` (Scouting; Beneficial insects), `lat.md/weather.md`.

## What the source shows

### Rights
- `acquireWaterRight` (`src/farmbench/engine/water-rights.ts:225-277`) writes
  one right (`WR-<field>`) and one well (`WELL-<field>`) with
  `priorityYear = yearIndex`, `expiresYearIndex = yearIndex + max(1, years)`,
  pump efficiency 0.65 and condition 100.
- `ensureFieldWater` (`:180-216`) lazily creates the legacy implied right for
  `home_yard`/`irrigation_pivot` parcels and returns `undefined` when a parcel
  has no features and no right, which blocks irrigation.
- `normalizeWater` (`:121-139`) resets `usedMl` once per crop year.

### Well capacity
`wellCapacityMm` (`:286-301`) is the single drought-discounted capacity:
`capacityLpm × 1440 × condition/100 × (1 - severity × 0.25)` divided by
`acres × 4,046.8564224 L/acre-mm`. `droughtSeverityForState` (`:310-319`) derives
severity from the active drought event, staying 0 when absent.

### Feasibility (order-time gate)
`checkIrrigationFeasibility` (`:643-779`) rejects in this order: live burst
(`PIPE_BURST_ACTIVE`), no right, saturated soil, below wilting with no crop,
acreage above the permit, annual volume, and daily well capacity (with
`suggestedMm`, `enablingTool: 'irrigate_field'` and remedies). The acres check
uses the permit's `acres`, not the field's, so a right bought for fewer acres
still binds.

### Sensing
- `get_water_status` (`src/farmbench/tools/registry/water.ts:115-...`) publishes
  rights/remaining litres, per-field well capacity, pumped-today mm,
  winterisation, burst state, window advice, catalog source comparison and a
  drought outlet advisory. It publishes no hidden soil moisture.
- `sensorIrrigationAdvice` (`src/farmbench/engine/sensor-irrigation.ts:197-226`)
  returns field moisture plus a bounded seeded error
  (`BASE_MOISTURE_ERROR_MM × noise`), addressed by `(seed, sensors, day,
  year-aware phase)`, and a confidence label. Hidden truth is not published; the
  estimate is.
- `test_well` (`tools/registry/water.ts:519-588`) charges `WELL_TEST_COST_CENTS`
  and raises condition by 5 (capped 100). There is no per-day idempotency: the
  action is repeatable and each repeat is paid. `fieldId` is ignored when
  `wellId` is also supplied without an `ignoredArgs` echo - a small policy drift.

## Weaknesses found

- **Annual cap bypass:** re-purchasing overwrites the right with `usedMl: 0`
  (`acquireWaterRight`, `:245-253`), so the year's remaining allocation is
  restored for the purchase price. See DWL-01.
- **Expiry off-by-one:** `ensureFieldWater` rejects only when
  `expiresYearIndex < yearIndex` (`:202-207`), so a right bought for `years` still
  works through the whole `expiresYearIndex` year. See DWL-09.
- **Capacity regression accepted by default:** `buy_water_right` warns but does
  not refuse when the new well is weaker, unless the caller passes
  `allowCapacityRegression: false` (`tools/registry/water.ts:423-440`); the doc
  says an existing higher-flow well "still gates real downgrades"
  (`lat.md/land-water.md:33`). See DWL-06.
