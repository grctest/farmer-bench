# Stages 4-6: source selection, volume/energy/stage weights, yield & uniformity

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime
not re-probed.

## Stage 4 - Source selection under drought

`selectWaterSource` (catalog/water.ts:118) filters on `annual_limit_ml >= requiredMl`
(line 139) and `waterSourceDroughtAvailability > 0` (line 140), then sorts by
`waterSourceCostCents` asc, `reliability_pct` desc, id (lines 145-151).

`waterSourceDroughtAvailability` (catalog/water.ts:63):
- well: `1 - 0.25*severity` (line 74)
- reclaimed: `1 - 0.1*severity` (line 75)
- surface: cutoff `0.35 + (1-reliability)*0.5`, returns 0 past cutoff else
  `1 - severity/cutoff` (lines 76-78)

All deterministic functions of seeded drought severity. The drought cut is exposed to
the agent through `waterSourceDailyCapacityLpm` (catalog/water.ts:101) used by
`buy_water_right` (registry/water.ts:333) and the status readout. Verified.
`waterSourceReliableFlowLpm` clamps reliability to 0..1 (catalog/water.ts:53-56).

## Stage 5 - Volume, energy and stage weights

| Symbol | Value / behaviour | file:line | Evidence |
|---|---|---|---|
| `LITRES_PER_ACRE_MM` | 4,046.8564224 | water-rights.ts:73 | source-verified |
| `wellCapacityMm` | capacity*1440*condition*(1-0.25*drought)/acres | water-rights.ts:283-298 | source-verified |
| `irrigationVolumeLitres` | mm*acres*4046.8564224, rejects negative | water-rights.ts:774 | source-verified |
| `irrigationEnergyKwh` | (litres/1e6)*(kwhPerMl/eff), eff clamp 0.05..1 | water-rights.ts:785 | source-verified |
| `irrigationEnergyCostCents` | round(kwh*price), safe-integer check | water-rights.ts:800 | source-verified |
| `irrigationStageWeight` | corn flowering 1.5, grain fill 1.25; soybean grain fill 1.4; sugar-beet vegetative 1.3; planted/emergence 0.7; mature/failed 0.5 | water-rights.ts:819-849 | source-verified |

`wellCapacityMm` is the single transient drought discount shared by feasibility and
settlement (doc lines 279-282). Energy is charged into the utilities/cash ledger in
`applyIrrigateCompletion` (water-rights.ts:1930-1946) as whole cents. Stage weight is
surfaced by `irrigationWindowAdvice` (water-rights.ts:863) and consumed in status reads.
Note: `irrigationEnergyCostCents` defaults to 12 c/kWh; per-source tariffs (surface 11,
reclaimed 10) are supplied by `right.energyCostCentsPerKwh` (registry/water.ts:381) when
present. Verified from source; exact per-source tariff rows live in
`catalog/data/water/water.json` and are not re-derived here.

## Stage 6 - Yield effect and uniformity

- `pivotUniformityFactor` (water-rights.ts:883): `>=85` -> 1; else
  `max(0.5, 0.55 + pct/200)`; `clogged = pct < 70`. Matches the documented formula.
- `walkPivotInspection` (water-rights.ts:904) is reached through `inspect_pivot`
  (tools/registry/field-work.ts:487).
- `setVariableIrrigation` (variable-irrigation.ts) stores bounded 0.5-1.5 zone
  multipliers; `variableIrrigationFactor` scales settlement.
- `sensorIrrigationAdvice` (sensor-irrigation.ts) is a seeded noisy reading that never
  publishes exact moisture; reached through `schedule_irrigation`.
- The live yield path is `soil.ts#waterStress`, not the advisory
  `yield.ts#waterStressFactor`. A clogged pivot delivers a reduced depth
  (`pivotUniformityFactor` at settlement), which raises water stress on the served
  field and lowers yield.

Not re-probed: the exact magnitude of yield loss for a clogged pivot is a runtime
quantity; source shows the factor feeds delivered depth, which feeds `waterStress`.

## Stage verdicts
- Stage 4: fully functional.
- Stage 5: fully functional.
- Stage 6: fully functional (advisory helpers correctly separated from live path).
