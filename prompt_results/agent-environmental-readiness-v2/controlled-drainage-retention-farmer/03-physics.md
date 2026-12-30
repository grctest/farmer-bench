# Stage 3 — Physics

**Question:** do `effectiveDrainageCoefficientMmPerDay` and
`tileDrainageForSoilWater` change the daily water balance on the very next tick?

- Evidence class: `source-verified` + `runtime-probed` (seed 1,
  `probes/probe-physics.seed1.ts` → `probes/probe-physics.seed1.out`).
- Status: **wired to the very next tick, but the controlled-outlet direction is
  inverted below field capacity and the age-growth never reaches the capacity
  term.**

## What works

`settleFieldWeatherAndSoil`
(`src/farmbench/engine/agronomy-field-weather.ts:295-320`) computes
`drainageRetentionFactor = controlledDrainageRetention(field.drainage, day, {waterMm: soilWater + precip, fieldCapacityMm})`,
passes it to `tileDrainageForSoilWater` (which calls `dailyTileDrainageMm` and
thus `effectiveDrainageCoefficientMmPerDay`), and passes both the factor and the
tile depth to `updateSoilWithFlux` — the single writer of soil water
(`src/farmbench/engine/soil.ts:521`).

One dispatcher tick (`end_phase` from a `day 100 morning` state, original
seed-1 weather) on the same tiled field:

| soil water before | free after | controlled after | blocked after |
|---|---|---|---|
| 190 | 188.325 | **186.375** | 188.325 |
| 199 | 197.325 | **195.375** | 197.325 |

All three deltas include the same −1.675 mm evapotranspiration. The controlled
value is −3.625, i.e. an extra 1.95 mm of tile drainage on a **dry** day; the
blocked value is identical to free because the admissible soil state never
exceeds field capacity (a 205 mm state is rejected by `assertSoilState` with
`INVARIANT_VIOLATION: soil water profile is invalid`).

The pure helpers show the same at 190 mm: `tileDrainageForSoilWater` returns 0
for free, **1.95 mm** for controlled and 0.4875 mm for blocked (6 h step).
On a rain tick (day 45, 11 mm regional rain, water 196 → free 199.2375,
controlled 200) the wetness override zeroes retention and the controlled field
ends slightly wetter only because its effective coefficient is still 7.8 vs 12.

## What is broken or missing

1. **Inverted threshold.** `tileDrainageForSoilWater`
   (`src/farmbench/engine/tile-drainage.ts:311-325`) computes
   `excess = max(0, water - fieldCapacity * (1 - retention))`. Higher retention
   **lowers** the water level at which tile drainage starts (at retention 0.6,
   from 200 mm to 80 mm), so a "controlled" outlet pumps sand-dry soil down to the
   tile floor (152 mm) instead of holding water. Free drainage, the open outlet,
   leaves water at 190 mm alone. This is the opposite of the documented
   "holds water in dry periods and releases in wet ones."
2. **Age growth never reaches capacity.** `effectiveDrainageCoefficientMmPerDay`
   computes `outletControlFactor` from `controlledDrainageRetention(field,
   field.outletSetDay ?? 0)`, i.e. age 0 → 0.35 → factor 0.65 → 7.8 mm/day, for
   the whole life of the field. The only use of the growing day-aware retention
   is the leg above, which is the inverted threshold. A `retentionPct` of 60 and
   an effective coefficient of 7.8 are therefore mutually inconsistent
   (`probes/probe-retention.seed1.out` days 26/60).
3. **Wetness override stops retention in rain.** The tick passes
   `waterMm = soil.waterMm + precip`; any rain that brings water to field capacity
   resets retention to 0 before the threshold is applied. That kills the only
   retention path in the exact weather the lens is about.
4. **Night reads retention 0.** `advanceDrainageNight`
   (`src/farmbench/engine/automation.ts:359-371`) calls
   `drainageNightEffects` without `drainageRetentionFactor`, so the night
   advisory `drainedMm` and the persisted `trafficabilityGain` use retention 0
   and the frozen coefficient.

## How to fix

- In `tileDrainageForSoilWater`, do not lower the excess threshold with
  retention. Keep the threshold at (or above) field capacity and reduce the
  drainable depth by `(1 - retention)` (the same direction `updateSoilWithFlux`
  already uses for `gravityDrainage`), so controlled outlets hold water:
  `excess = max(0, water - fieldCapacity)` and
  `cap = effectiveCoefficient * (1 - retention) * hours/24`, or raise the
  threshold to `fieldCapacity * (1 + retention)`.
- Thread the current clock day through `effectiveDrainageCoefficientMmPerDay`
  and its calls in `get_drainage_status`, `get_drainage_risk`, `get_field_status`,
  `buildObservation`, `fieldTileValueCents` and `drainageNightEffects`.
- Remove the `waterMm >= fieldCapacityMm → 0` override in
  `controlledDrainageRetention` (or replace it with a graded release above a
  published drain trigger) and pass the same factor into the Night drainage pass.

## References

- `lat.md/weather.md#Per-field weather and soil settlement`
- `lat.md/weather.md#Tile drainage, soil water, and pollination`
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
- `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater`
- `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`
- `src/farmbench/engine/soil.ts#updateSoilWithFlux`
- `src/farmbench/engine/automation.ts#advanceDrainageNight`
