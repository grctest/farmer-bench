# 4. Nectar collection

**Lens question:** Does daily honey gain rise on optimal days and fall to zero
on cold, hot, wet or windy days, or is it a flat constant?

**Verdict:** Works. Daily honey gain is proportional to the weather-gated
`forageIndex` and is exactly zero on grounded days.

## Design intent (docs)

- `lat.md/livestock.md#Apiary` — `createApiarySystem` runs colonies,
  `updateColony` advances them, and the calibrated bloom calendar and honey
  bands live in `CALIBRATED_APIARY`.
- `lat.md/livestock.md#Winter ration and honey storage` — colonies consume a
  calibrated daily ration outside the nectar season, so timing a harvest
  matters.

## Current implementation (source)

- `src/farmbench/engine/bees.ts#createApiarySystem` computes
  `forageWeather = settlementForageIndex({ weather, smokeIndex, drought, ... })`
  and passes it to `updateColony` as `BeeUpdate.forageWeather`.
- `src/farmbench/engine/bees.ts#updateColony`:
  `honeyKg += nectarFlow * (population / 10000) * (healthPct / 100) * (update.forageWeather ?? 1)`.
- `nectarFlow` in `createApiarySystem` is
  `daily_nectar_flow_kg * placementFactor * bloomMultiplier * (1 - sitingHazard)
  / 4 * water.nectarFactor`, only when in the nectar season (days 60–240) and
  queenright and not rented.
- `src/farmbench/catalog/data/apiary/apiary.json` sets
  `nectar_season_start_day` = 60, `nectar_season_end_day` = 240,
  `daily_nectar_flow_kg` = 0.08 as the catalog baseline.

## Evidence

- `source-verified`: `updateColony` multiplies by `forageWeather`; the tick
  computes it from `settlementForageIndex` (not a constant).
- `runtime-probed` (seed `1`, 365 days × 4 phases, 2 established hives):
  - grounded days in season: **0 gain on every grounded day** (6 in-season
    grounded days, all 0);
  - optimal days (`index >= 0.75`, n = 108): mean gain **0.074 kg/day**
    (top days 0.097 kg/day);
  - non-grounded days overall: mean gain **0.031 kg/day** (includes cold/mid
    days and a handful of low-index days);
  - zero-gain in-season days were exactly the grounded days
    (e.g. day 97 `precip 7.7` → 0; day 125 `precip 6.3` → 0).
- `runtime-probed`: max standing honey reached **6.03 kg per hive at day 240**
  (end of nectar season) and then fell by `~0.148 kg/hive/day` during the
  winter ration, confirming the timing window.
- `runtime-probed`: with weekly `manage_bees action=water` (28 L per hive),
  the same seed produced **24.74 kg** by day 240 vs **12.06 kg** unwatered
  (~2.05×), matching `COLONY_WATER_STRESS_NECTAR_FACTOR` = 0.5.

## What works

- Weather is a live multiplier on daily nectar gain, not cosmetic.
- Grounded days zero the gain; optimal days are ~5× the mid/cold average.
- Bloom (`bloomMultiplier`) and placement (`placementFactor`) are applied
  separately from the weather index, so they do not double-count.
- Water stress (`COLONY_WATER_STRESS_NECTAR_FACTOR` = 0.5) and siting hazard
  also reduce nectar, and the agent can see `waterStressed` in the observation.

## Gaps

1. **Water stress halves nectar and is easy to miss.** A freshly established
   colony starts at `COLONY_WATER_DEFAULT_L` = 4 L and consumes 1 L per tick;
   an agent that never calls `manage_bees action=water` forages at half nectar
   all season (`waterStressed` is published but no alert fires). This is a
   separate water mechanic, not weather, but it directly caps honey gain.
2. **Nectar season is calendar-only at the tick.** `inNectarSeason` uses days
   60–240 and is independent of actual weather; outside that window no nectar
   flows even on a perfect day.

## Fixes

- Consider surfacing `waterStressed` as an observation alert with enabling
  tool `manage_bees action=water` (it already exists as a field on
  `ApiaryObservation`).
- Document the fixed 60–240 nectar window in `lat.md/livestock.md#Apiary` as
  an explicit constraint on the weather-gated season.
