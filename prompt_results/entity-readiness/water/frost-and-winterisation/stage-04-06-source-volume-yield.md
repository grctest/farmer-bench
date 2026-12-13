# Stages 4-6: source selection, volume/energy/stage weights, yield & uniformity

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime **not re-probed**; all rows source-verified.

## Stage 4 - Source selection under drought

`selectWaterSource` (`src/farmbench/catalog/water.ts:119-155`):

- filters `waterSourceDroughtAvailability(source, severity) > 0`,
  `annual_limit_ml * availability >= requiredMl`, and the optional daily LPM
  (:137-147);
- sorts by `waterSourceCostCents` asc, `reliability_pct` desc, canonical id
  (:148-154). Deterministic for a seeded severity.

`waterSourceDroughtAvailability` (`catalog/water.ts:63-79`): well
`1 - 0.25*severity`, reclaimed `1 - 0.1*severity`, surface cutoff
`0.35 + (1-reliability)*0.5` returning 0 past it. `waterSourceReliableFlowLpm`
clamps reliability to 0..1 (:49-57). The live catalog
(`catalog/data/water/water.json`) ships `domestic_well` (well, 25 ML, 150 LPM,
92% reliable, 12 c/kWh) and `river_surface_right` (surface, 80 ML, 420 LPM, 75%,
11 c/kWh); no reclaimed source is shipped, so the reclaimed branch is latent
until a catalog row exists.

The severity cut is visible to the agent through `get_water_status`
(`src/farmbench/tools/registry/water.ts:150-230`: per-source availability,
capacity, cost, recommended source) and through `buy_water_right`'s
`droughtAdjustedCapacityLpm`.

Stage verdict: **fully functional**.

## Stage 5 - Volume, energy and stage weights

| Symbol | Behaviour | file:line | Evidence |
|---|---|---|---|
| `LITRES_PER_ACRE_MM` | 4,046.8564224 | `water-rights.ts:73` | source-verified |
| `wellCapacityMm` | `capacityLpm*1440*condition*(1-0.25*drought)/(acres*4046.8564224)` | `water-rights.ts:286-301` | source-verified |
| `irrigationVolumeLitres` | `mm*acres*LITRES_PER_ACRE_MM`; rejects negative | `water-rights.ts:782-790` | source-verified |
| `irrigationEnergyKwh` | `(litres/1e6)*(kwhPerMl/eff)`, eff clamp 0.05..1 | `water-rights.ts:793-809` | source-verified |
| `irrigationEnergyCostCents` | `round(kwh*price)`, safe-integer check | `water-rights.ts:812-828` | source-verified |
| `IRRIGATION_STAGE_WEIGHTS` / `irrigationStageWeight` | corn flowering 1.5, grain fill 1.25; soybean grain fill 1.4; sugar-beet vegetative 1.3; planted/emergence 0.7; mature/failed 0.5 | `water-rights.ts:831-861` | source-verified |
| `irrigationWindowAdvice` | current weight, peak window, peak stages, per-stage weights | `water-rights.ts:877-900` | source-verified |

`wellCapacityMm` is the one transient drought cut shared by feasibility
(`checkIrrigationFeasibility:749-752`) and settlement
(`applyIrrigateCompletion:1747-1755`). Energy is charged to `utilities`/`cash`
in whole cents at `water-rights.ts:1858-1877, 2017-2033`; a denied pass returns
before any ledger write.

Stage verdict: **fully functional**.

## Stage 6 - Yield effect and uniformity

- `pivotUniformityFactor` (`water-rights.ts:907-925`): `>=85` -> 1; else
  `max(0.5, 0.55 + pct/200)`; `clogged = pct < 70`. Exact.
- `walkPivotInspection` (`water-rights.ts:928-948`) is reached through
  `inspect_pivot` (`src/farmbench/tools/registry/field-work.ts:504-...`).
- `setVariableIrrigation` (`src/farmbench/engine/variable-irrigation.ts:136-165`)
  stores bounded 0.5-1.5 per-zone factors, rejects duplicate/unknown zones;
  `settleVariableIrrigation` (:100-124) settles each zone once and
  `variableIrrigationFactor` (:78-92) is the acre-weighted scalar for callers
  that cannot read zones.
- `sensorIrrigationAdvice` (`src/farmbench/engine/sensor-irrigation.ts`) is a
  seeded noisy reading of true moisture; the exact hidden moisture is never
  published. Reached through `schedule_irrigation`
  (`src/farmbench/tools/registry/crop-animal-expansion.ts:293-340`).
- Live yield path: `soil.ts#waterStress` through the ET-deficit path
  (`src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`).
  `yield.ts#waterStressFactor` (`:94`) has no production caller - it appears
  only in public exports and the advisory label table
  (`src/farmbench/engine/timing-curves.ts:1168`) - confirmed by grep.

A clogged pivot reduces delivered depth (`pivotUniformityFactor` at
`water-rights.ts:1815`), which raises water stress on the served field. The exact
yield magnitude is a runtime quantity and is **not re-probed**.

Stage verdict: **fully functional** (advisory vs. live helpers correctly
separated).
