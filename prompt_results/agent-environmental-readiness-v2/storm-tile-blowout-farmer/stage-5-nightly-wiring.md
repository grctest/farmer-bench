# Stage 5 - Nightly wiring: is blowout evaluated each night in the agronomy loop?

## What works (source-verified)

- `settleFieldWeatherAndSoil` is called from `createAgronomySystem` on every agronomy tick
  (`src/farmbench/engine/agronomy.ts`), and the blowout block lives inside it, so it is part of
  the standard season loop rather than an on-demand helper
  (`src/farmbench/engine/agronomy-field-weather.ts`).
- The Night drainage pass `advanceDrainageNight` runs inside `runNightAutomations`
  (`src/farmbench/engine/scheduler/index.ts` -> `src/farmbench/engine/automation.ts`). It persists
  pond depth and the trafficability gain, decays tile condition once per year
  (`clock.day === 1`), and charges the annual tile + waterway maintenance to the ledger with a
  `DRAINAGE_MAINTENANCE` notice (`#advanceDrainageNight`).
- Soil-water settlement at Night uses the real tile coefficient: `tileDrainageForSoilWater` is
  the sole writer of tile drainage to soil water via `updateSoilWithFlux`
  (`src/farmbench/engine/soil.ts`, documented in `lat.md/weather.md`).

## What is broken or missing

- **Not night-gated.** The blowout roll runs on every agronomy tick (four per day) with a
  day-keyed draw and no `phase === 'night'` check; the hazard is effectively evaluated at all
  phases (Stage 2).
- **Two ponding authorities.** `advanceDrainageNight` passes
  `infiltrationMmPerDay = field.drainage.tile?.drainageCoefficientMmPerDay ?? 0`, while agronomy
  passes `infiltrationCapacityMm(texture, organicMatter)`. `wetSpotPondingDays` throws when
  infiltration is not positive, so a drainage record without a tile (possible via the yard-runoff
  seam or a legacy record) can throw in the Night pass, and the same field reports different pond
  depths in the two paths.
- The annual maintenance is charged on day 1 of each year from the current record, but there is
  no per-action maintenance for a waterway (fraction always 0).

## How to fix

1. Gate the blowout roll to Night or normalize it by tick cadence.
2. Use `max(1, infiltrationCapacityMm(field.soil.texture, field.soil.organicMatterPct))` in
   `advanceDrainageNight`, matching agronomy.
3. Add a waterway fraction/maintenance path (Stage 1/4).
