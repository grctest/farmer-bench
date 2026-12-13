# Stage 4 - Hail exposure

Goal: a field's hail-risk multiplier changes the damage from the same swath, and the swath
geometry respects the field's real location.

## What works

- Geometry: `weather.ts#hailSwathIntensity` places a seeded band (perpendicular offset
  +/-3,000 m, along-track +/-10,000 m, default 600 m width, minimum 50 m) oriented by the
  day's wind direction and returns 0 outside the band, 0..1 inside. `fieldLocationFromId`
  gives each field a stable centroid; a caller-supplied `locationM` overrides it.
- Pricing: `weather.ts#hailDamageForField` clamps regional and swath intensity and returns
  `regional * swath * max(0, hailRiskMultiplier)` capped at 1. The multiplier is applied
  in the live agronomy path in `agronomy.ts` (1725-1748): the swath intensity is computed
  from the field location, then `hailDamageForField` receives
  `microclimate.hailRiskMultiplier`.
- Hail intensity feeds `yield.ts#hailDamageFactor` and the young-stand kill gate
  (`crop-kill-gates.ts#HAIL_KILL_THRESHOLD`).
- `infrastructure-assets.ts` also prices hail damage on assets at the field via
  `hailSwathIntensity`.

## What is broken or missing

- **The background branch ignores the multiplier.** When the swath misses the field,
  `agronomy.ts` (1749-1754) prices `hailRegionalIntensity * HAIL_BACKGROUND_INTENSITY_SHARE`
  with no per-field multiplier; the in-band branch multiplies. `crop-kill-gates.ts`
  documents this as a known asymmetry (lines 37-40): a sheltered field just inside the band
  can price below a background field. See FMC-07.
- **The default cell layer ignores the profile.** `spatial/weather-field.ts#cellDelta`
  accepts `hailRiskMultiplier` and `locationM`, but `spatial/grid-tick.ts` supplies them
  only under `microclimateGridCouplingEnabled`; the profile-aware
  `#standardCellWeatherFor` is exported and unused. See FMC-04.
- **Asset hail uses id geometry only.** `infrastructure-assets.ts` calls
  `hailSwathIntensity` with `fieldId` but no `locationM` or profile, so a field whose agent
  set a centroid gets a different swath for its structures than for its crop.
- Identity split: the catalog profile hashes `${parcelId}:${fieldId}` while swath geometry
  hashes `fieldId` alone unless `locationM` is explicit (FMC-05).

## Evidence

`src/farmbench/engine/weather.ts#hailSwathIntensity` (1550-1599),
`#hailDamageForField` (1601-1611),
`src/farmbench/engine/agronomy.ts` (1720-1755),
`src/farmbench/engine/crop-kill-gates.ts#HAIL_BACKGROUND_INTENSITY_SHARE` (20-42),
`src/farmbench/engine/infrastructure-assets.ts` (1387-1396),
`src/farmbench/engine/spatial/weather-field.ts#cellDelta` (296-305).
