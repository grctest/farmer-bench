# Rights, well capacity, and sensing

Docs: `lat.md/land-water.md#Water rights`, `#Irrigation timing`; `lat.md/tool-catalog.md#Water and advanced systems`.
Source: `src/farmbench/engine/water-rights.ts`, `src/farmbench/tools/registry/water.ts`, `src/farmbench/engine/sensor-irrigation.ts`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`.

## Observed (source-verified)

### Rights and feasibility

- `DEFAULT_ANNUAL_LIMIT_ML = 25` and `LITRES_PER_ACRE_MM = 4_046.8564224` are published constants (water-rights.ts:83-90); a caller cannot negotiate the cap down or up.
- `acquireWaterRight` (236) creates a field-scoped right with priority year, expiry and a well at 0.65 pump efficiency; `checkIrrigationFeasibility` (646) is the gate; `wellCapacityMm` (297) converts `capacityLpm x 1440 x condition/100 x (1 - droughtSeverity x 0.25)` into mm over the field acres.
- `irrigationVolumeLitres` (785) rejects negative depth; `irrigationEnergyCostCents` (815) prices kWh at 12c; `irrigationStageWeight` (854) is stage-weighted; `pivotUniformityFactor` (910) floors delivered depth at 0.5 for a clogged pivot.
- The order-time gate `assertIrrigationOrderGates` is shared by `irrigate_field`, `schedule_irrigation` and `schedule_fertigation` (`lat.md/land-water.md#Water rights`), so no path can book around feasibility or setbacks.
- `get_water_status`, `buy_water_right` and `test_well` are registered tools (water.ts:117, 318, 521).

### Caller-input authority

`resolveWaterCallerInputs` / `resolveWaterCallerInput` reprices and clamps depths, refuses permits without rights, refuses variable-rate factors outside 0.5-1.5, treats asserted grades/prices as refused and moisture readings as advisory (`lat.md/land-water#Farm utilities`). A forged moisture or price key cannot move settlement.

### Sensing

- `sensorIrrigationAdvice` (sensor-irrigation.ts:239) proposes a pass from a bounded, seeded reading; error shrinks with an active soil probe and the exact hidden moisture is never published.
- Sensor drift accrues daily and is corrected by a priced recalibration (`SENSOR_DRIFT_ACCRUAL_PER_DAY`, `recalibrateSensor`).
- `fieldDecisionProjection` publishes next-rejection code, flow, tariff, reliability, curtailment and pivot factor from engine fields; every code maps to a sentence in `WATER_REJECTION_SENTENCES`.

## Verdict

**Guarded**: caps, feasibility, caller-input resolution and sensing honesty.
