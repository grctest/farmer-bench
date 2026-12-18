# Stage 3 - Heavy-rain crusting

Design basis: `lat.md/crops.md#Planting timing and weather losses`,
`lat.md/weather.md#Daily weather`, `lat.md/spatial-realism.md#Field zones`.

## What the code does (source-verified)

- `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`
  (lines 450-477) reads `CRUSTING_EMERGENCE` (lines 440-447): no loss at or below
  25 mm in 48 h, 20% minimum rising linearly to 35% at 75 mm, and only on
  `['loam', 'clay_loam']`.
- `src/farmbench/engine/weather.ts#dailyWeather` can produce crusting-intensity
  rain: wet days draw the calibrated Gamma amount (`summerConvective` shape 0.65
  scale 18.2 mm, `springStratiform` 0.88/9.5 mm in
  `src/farmbench/engine/calibrated-weather.ts#PRECIPITATION_GAMMA`), scaled by the
  monthly normal (clamped 0.2-3) and capped at 150 mm. Two-day totals above
  25 mm are common in wet spells.
- `src/farmbench/engine/crop-zones.ts#cropWeatherStress` (lines 1848-1959)
  computes a 48 h rain total, applies loss only on a *new* event while the stand
  is `planted`/`emergence` (lines 1865-1872), thins the emerged population
  (lines 1877-1884) and derives `replantRecommended` through
  `replantTriggered` (lines 1889-1898). The 48 h total is
  `field.rainMmLast24h + dayRainMm` when the accumulator exists, else
  `prior * 0.875 + dayRainMm / 4` (lines 1859-1864).
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` consumes it for the
  **whole-field** stand only: `crustEmergenceFactor` multiplies
  `physicalQuality` (lines 1850-1853), which enters `dailyQuality` ->
  `cumulativeQuality` and therefore harvest yield; telemetry writes
  `crustLossPct`, `emergedPlantsPerAcre`, `crustRain48hMm` and
  `replantRecommended` (lines 1960-1972). This is a real settlement input, not a
  notice.
- The observation raises `crop:crust:<field>` at `crustLossPct >= 10` with
  `get_replant_advice` as the enabling tool, and a canola-specific alert adds a
  run-day deadline (`src/farmbench/engine/observe-alerts.ts`, lines 1294-1326 and
  1514-1548).

## Gaps for an agent

### Critical: zone stands never crust (C1)

The opening field is always zoned (`scenario.ts` lines 729-750; `zonesEnabled`
is resolved in `src/farmbench/engine/run-config.ts` lines 82-86/112-122 but is
never passed to `buildStartingState` from `src/farmbench/engine/facade.ts` lines
190-195, and there is no tool that removes zones). Zoned planting writes
`zone.cropStand` (`crop-zones.ts#plantZone`, lines 576-600), leaving
`field.cropStand` undefined. `cropWeatherStress` reads only `field.cropStand`,
and the zone tick (`crop-zones.ts#advanceZoneTick`, lines 686-843, called from
`agronomy.ts` lines 2124-2169) receives no crust input and no quality inputs at
all. Consequences on the default run: no crust loss, no `crustLossPct`, no
replant trigger, no `crop:crust` alert, and the crust-breaking `roll` recovery
(crop-operations.ts lines 2166-2275) is skipped because roll is a zone-committable
operation (`src/farmbench/engine/scheduler/zone-commit.ts` lines 18-31, 168-177)
and the whole-field handler is bypassed (`scheduler/index.ts` lines 2590-2623).

### Other gaps

- Texture gate: `silt_loam` is a first-class texture with its own field capacity
  and nutrients (`src/farmbench/engine/soil.ts`, lines 31, 125, 163) and can be
  the texture of an acquired parcel (leases/land auctions map A classes to
  `silt_loam`), but it never crusts and nothing in the observation says the
  mechanic does not apply (M2).
- Accumulator (L1, partially resolved): `rainMmLast48h` is now persisted on the field by `weather.ts#nextFieldRainAccumulator` (lines 151-169) and published by `get_field_status` (lines 657-658), but the crust path still uses the phase-decay fallback (`prior * 0.875 + dayRain / 4`) and never reads it, so the under-count remains.
- Event detection compares against the *stored* 48 h total, so a second storm of
  equal intensity after a dry day is not a "new event" and applies no loss (L6).
- New (N1): the detector has no since-planting baseline. `cropWeatherStress`
  compares `field.rainMmLast24h + dayRainMm` against `stand.crustRain48hMm ?? 0`
  and never checks the stand's planting day, while `createCropStand`
  (`phenology.ts` lines 464-503) starts a fresh stand with no crust baseline.
  Rain that fell before planting - or the storm that triggered a replant - is
  therefore charged as a crust event on the new stand, and the replant can be
  re-flagged immediately.
- New (N2): a fit roll halves `stand.crustRain48hMm` (`crop-operations.ts`
  lines 329-337, written back at 2237). The next agronomy pass sees the
  unchanged current 48 h total above that halved prior and re-applies crust
  loss, overwriting the roll's recovery. The wet-roll branch also adds a flat 5
  points (`rainMm: 5`, line 2204) regardless of real rain, and `crustLossPct`
  is read as cumulative there while agronomy writes it as the last event's loss
  (B1).
- `crustLossPct` has two writers with different meanings: agronomy writes the
  last event's loss (line 1961-1963), while the roll recovery reads it as a
  cumulative loss (`src/farmbench/engine/crop-operations.ts`, lines 272-294,
  2196-2257). Repeated events therefore understate the loss the roll sees.
- The thinning only reaches quality when a replant target exists: `priorEmerged`
  needs `stand.targetPlantsPerAcre ?? replantTargetForCrop(cropId)`
  (crop-zones.ts lines 1873-1888). `REPLANT_TRIGGERS` covers only corn, soybean,
  oats, barley, pumpkin, canola, potato and sugar beet
  (timing-curves.ts lines 484-542), so `corn_early`, winter wheat, alfalfa, dry
  bean, sorghum, sunflower, flowers and cover crops get a `crustLossPct`
  telemetry value and an alert but **no** emergence or quality effect (M6).

## Verdict

**Not functional end-to-end on the default run.** Whole-field crusting is real
and reaches yield, but the default field's stand lives in zones, which never
crust. Calibration scope (textures), the accumulator and the event-baseline
bugs (N1, N2) are secondary weak points; the roll's recovery is not durable.
