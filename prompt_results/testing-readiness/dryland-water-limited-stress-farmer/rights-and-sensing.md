# Rights, well capacity, and sensing

Docs: `lat.md/land-water.md#Water rights`, `#Irrigation timing`, `#Farm utilities`; `lat.md/tool-catalog.md#Water and advanced systems`; `lat.md/crop-operations.md#Crop operations`.

Source: `src/farmbench/engine/water-rights.ts`, `src/farmbench/tools/registry/water.ts`, `src/farmbench/engine/sensor-irrigation.ts`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`.

## Runtime-probed (seed 1, `play` CLI)

### Opening water status

`get_water_status {}` at opening returned:

- `water: { rights: [], wells: [], irrigationEvents: [] }`
- `recommendedSourceId: "river_surface_right"`, `requiredMl: 25`
- sources: `domestic_well` 25 ML, reliable flow 138 LPM, cost 22c/ML, settled 33.23c/ML; `river_surface_right` 80 ML, reliable flow 315 LPM, cost 10c/ML, settled 15.23c/ML (recommended)
- field row: `winterisation {winterised:false, overdue:false, dueDay:280}`, `burst:false`, `wellCapacityMmAtAcres: 0`, `pumpedTodayMm: 0`

### Buying a right and testing the well

- `buy_water_right {fieldId:'F-001', sourceId:'river_surface_right', years:1}` -> `OK`, `costCents: 282000`, right `WR-F-001` (surface, 80 ML, expires year 1), well `WELL-F-001` at 315 LPM, 0.9 kWh/ML, 11c/kWh. Warning: `capacity_regression:provisional-default-3000->315 LPM; catalog parity baseline is 138 LPM`.
- `test_well {fieldId:'F-001'}` -> `OK`, `costCents: 25000`, condition 100, `lastTestYearIndex/lastTestDay` stamped.
- Status afterwards: right remaining 80,000,000 L, `wellCapacityMmAtAcres: 2.802`.

## Source-verified

### Published constants

`LITRES_PER_ACRE_MM = 4_046.8564224` (`water-rights.ts:88`), `DEFAULT_ANNUAL_LIMIT_ML = 25` (`:95`), `DEFAULT_WELL_FLOW_LPM = 3_000` (`:98`), `DEFAULT_ENERGY_KWH_PER_ML = 1.8` (`:101`), `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12` (`:104`), `DEFAULT_PUMP_EFFICIENCY = 0.65` (`:107`).

### Implied legacy right and well

`defaultRight` is 25 ML over the field (`:216-228`). `defaultWellCapacityLpm` spreads the deliverable annual volume across the crop year and caps it at 3,000 LPM (`:165-172`): for 25 ML that is `25e6 / (365*1440)` ~= 47.6 LPM. `ensureFieldWater` lazily creates both when a parcel supports irrigation (`home_yard` or `irrigation_pivot`) (`:257-293`).

The status read only projects *persisted* rights and wells (`tools/registry/water.ts:226-305`), so it shows nothing at opening even though the first feasibility check would create them. That read/write disagreement is finding D8-1.

### Well capacity

`wellCapacityMm(well, acres, droughtSeverity, sourceType)` = `capacityLpm * 1440 * condition/100 * droughtAvailability / (acres * LITRES_PER_ACRE_MM)` (`:366-384`). Drought availability comes from the catalog curve: wells keep a 25% cut, reclaimed 10%, surface rights fall to zero at a reliability-derived cutoff (`:150-159`, `src/farmbench/catalog/water.ts#waterSourceDroughtAvailability`).

### Feasibility gate

`checkIrrigationFeasibility` (`:718-859`) checks, in order: burst pipe stamp, lazily ensured right, soil saturated, below wilting point with no stand, right acreage, remaining annual volume (curtailment-aware), then well capacity minus today's pumped litres. Rejections carry codes `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`, `BELOW_WILTING_POINT`. `assertIrrigationOrderGates` is the shared order-time gate for `irrigate_field`, `schedule_irrigation` and `schedule_fertigation` (`lat.md/land-water.md#Water rights`).

### Caller-input authority

`WATER_OUTLET_OVERRIDE_KEYS` refuses caller grade/moisture/drought/price/buyer labels (`:410-423`). `resolveWaterCallerInput`/`resolveIrrigationCallerInputs` treat moisture readings as advisory, refuse variable-rate factors outside 0.5-1.5, refuse permits without rights, reprice/clamp depths and refuse asserted grades or prices (`lat.md/land-water.md#Farm utilities`, `lat.md/crop-operations.md#Operation handlers`).

### Sensing

`sensorIrrigationAdvice` (`sensor-irrigation.ts:239+`) draws a bounded seeded reading addressed by `rngPhaseCoordinate(yearIndex, 'morning', 'moisture', fieldId)` - year-aware - and its error shrinks with an installed soil probe; the exact hidden moisture is never published. Drift accrues at `SENSOR_DRIFT_ACCRUAL_PER_DAY = 0.02` on absolute days (`advanceSensorDriftNight` uses `yearIndex * 365 + day`, `:101-130`) and `recalibrateSensor` is the priced recovery (`:326+`).

### Forecast/decision projection

`fieldDecisionProjection` publishes source, flow, tariff, reliability, persisted and advisory curtailment, pivot factor and `nextRejectionCode` from a 1 mm probe of the feasibility gate, with a sentence for every code (`lat.md/land-water.md#Water rights`).

## Verdict

**Guarded:** caps, feasibility, caller-input resolution, sensing honesty. **Not guarded:** status-vs-gate consistency (D8-1, D8-2).
