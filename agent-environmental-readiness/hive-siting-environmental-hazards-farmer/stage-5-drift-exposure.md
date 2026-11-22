# Stage 5 — Drift exposure

The persona expects a bad site to be poisoned by spray drift, with exposure varying by site and weather. Apiary drift is a live state mutation — it can debit colony health and beekeeper standing — but it is a flat probability roll gated on *any* active spray work order anywhere, with no wind, direction, distance, buffer or setback geometry. The documented spatial drift helpers are used only by crop spray, not by bees.

## What works

- In `createApiarySystem` (`src/farmbench/engine/bees.ts:595`), a colony with `placement === 'spray_adjacent'` and an active `'spray'` work order (`bees.ts:628-634`) rolls a seeded `uniform` on the `apiary` stream at most once per day (`lastDriftExposureOrdinal`, `:684-707`) against `rules.spray_drift_exposure_probability`.
- On exposure it debits `rules.spray_drift_health_loss_points` from `colony.healthPct` (`bees.ts:761-768`), computes `beekeeperFallout` once per colony-day (`:769-777`), and records `lastDriftExposureOrdinal` into state (`:922-924`). Catalog values: probability `0.1`, loss `5`, provenance `estimate`/`low confidence` (`src/farmbench/catalog/data/apiary/apiary.json`). [[lat.md/livestock#Apiary]]
- Tests pin the mechanic: `tests/unit/engine/bees.test.ts:450-531` asserts at most one seeded drift penalty per day with probability forced to 1; `tests/unit/engine/apiary-hive-management.test.ts:397-413` asserts bloom drift damages the beekeeper relationship. [[lat.md/weather#Field weather]]

## What is broken or missing for an AI agent

- **`driftDepositionFactor` is not applied to hives (F-04).** `src/farmbench/engine/weather.ts:803-833` implements full wind/direction/distance/buffer geometry (`alignment > 60 → 0`, `directional * distanceDecay * (0.4 + 0.6 * windPush)`). Its only production callers are crop spray: `crop-interventions.ts:25,261` and `crop-operations.ts:63,586`. `bees.ts` never imports it, so apiary drift ignores where the sprayer actually was and which way the wind blew.
- **`driftSetbackDistanceM` is dead code (F-04).** `weather.ts:836-847` (`baseBufferM + max(0, windMs−5)*6`) has **no callers anywhere in `src/`**. The setback that should nullify a downwind hive is never computed. [[lat.md/weather#Field weather]]
- **Drift is field-agnostic (F-10).** The gate is `state.workOrders.some(order => order.operation === 'spray' && ...)` (`bees.ts:628-634`), not "a spray order on the apiary's field". A spray on a distant field can poison a hive; a nearby unscheduled spray does nothing. `fieldWeather` / `fieldLocationFromId` / `hailSwathIntensity` exist ([[lat.md/weather#Field weather]]) but are not used for apiary drift geometry.
- **`SITING_SPRAYER_ROUTE` is a parallel inert score (F-03).** `assessHiveSiting` returns that code with `colonyHealthPerDay: 0` (`apiary-quality.ts:374-381`) and `createApiarySystem` only branches on `SITING_STOCK_HAZARD` (`bees.ts:781`). There are two independent sprayer mechanics, one of which never costs anything.
- **Standing hit ignores distance (F-08).** The fallout is applied to every beekeeper neighbour (`bees.ts:1068-1075`), not `nearestSensitiveNeighbour` (`community.ts:234-250`) as drift-complaint risk weighting would imply.
- **The average cost is negligible (F-01).** A −5 hit with `p = 0.1` per tick on exposure days, at most once/day, is recovered by `updateColony`'s `+1/tick` (`bees.ts:201-206`) within five ticks, so it is a brief blip in honey and NAV, not a lethal site outcome.

## How to fix

- Import `driftDepositionFactor` and `driftSetbackDistanceM` into `bees.ts`; compute exposure as a seeded roll against the deposition factor from the actual spray order's source field and wind, returning zero inside the wind-scaled setback. Replace the `placement === 'spray_adjacent'` + global-spray gate (`bees.ts:687-707`) with this geometry, tied to the apiary seam `fieldId`.
- Make `SITING_SPRAYER_ROUTE` carry the resulting exposure cost (or delete it and expose `driftDepositionFactor` through `get_apiary_quality`), so one model drives both the score and the damage.
- Route standing fallout through `nearestSensitiveNeighbour` (`community.ts:234`) and expose `driftExposureLastDay`/factor in `apiaryQuality` (`foundation.ts:382-427`) and an `apiaryAlerts` drift warning with an enabling `reposition` tool.
- Calibrate `spray_drift_exposure_probability`/`spray_drift_health_loss_points` in `catalog/data/apiary/apiary.json` against the new geometry and assert a seeded bad-site season loses material honey/NAV versus a sheltered site.

## Evidence

Source-verified: `bees.ts:595,628-634,684-707,761-777,922-924,1068-1075`; `weather.ts:803-847`; `crop-interventions.ts:25,261`; `crop-operations.ts:63,586`; `apiary-quality.ts:374-381`; `community.ts:234-250`; `foundation.ts:382-427`; `catalog/data/apiary/apiary.json`; `tests/unit/engine/bees.test.ts:450-531`; `tests/unit/engine/apiary-hive-management.test.ts:397-413`. Runtime probe unavailable (environment EIO), see folder README.
