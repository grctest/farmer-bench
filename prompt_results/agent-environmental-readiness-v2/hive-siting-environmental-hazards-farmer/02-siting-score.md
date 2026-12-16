# Stage 2 — Siting score

Question: are the stock-route and sprayer-route penalties real, calibrated and visible?

## What works

- **source-verified** `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` returns a
  structured `HiveSitingAssessment` with `code`, `colonyHealthPerDay`, `herdHealthPerDay`,
  `hazardFactor`, `driftExposureFactor` and `note` for four outcomes:
  - `SITING_STOCK_HAZARD` (`stock_route`): 1.5 colony health/day, 1.0 herd health/day,
    hazard `0.25 × proximity`.
  - `SITING_WATER_HAZARD` (`water_point`): 1.5 colony health/day, 0.6 herd health/day,
    hazard `0.2 × proximity`.
  - `SITING_SPRAYER_ROUTE` (`spray_adjacent`): 0.375 colony health/day, hazard `0.15 ×
    proximity`, drift exposure `proximity`.
  - `SITING_OK` (`yard`, `near_bloom`): all zero.
- **source-verified** `neighbourProximity` is `max(0.2, min(1, 1 - km/5))` and clamps
  non-finite/negative distances to 1, so a neighbour 10 km away still leaves a 0.2 penalty.
- **source-verified** `src/farmbench/engine/bees.ts` applies `siting.colonyHealthPerDay / 4`
  per tick, accumulates `siting.herdHealthPerDay / 4` into `herdHazardPerTick`, reduces forage
  via `forageWeather * (1 - sitingHazard)` and emits one `HIVE_STOCK_HAZARD` /
  `HIVE_WATER_HAZARD` notice per colony-day.

## What is broken or missing

- **source-verified** `allowed` is `true` on every branch, including the stock-route branch.
  Siting never refuses a placement; it only prices a health debit. That is a defensible
  design (free will with consequences) but the field name `allowed` invites a UI to promise a
  refusal the engine never applies.
- **source-verified** `SITING_SPRAYER_ROUTE` emits `HIVE_STOCK_HAZARD` when it is not the water
  code (`bees.ts` notice mapping checks only `SITING_WATER_HAZARD`), so the agent sees the
  wrong notice label for a sprayer-route hazard.
- The hazard magnitudes are engine constants with no calibration band in
  `src/farmbench/validity/calibration.ts`; treat them as provisional model assumptions
  (**committed-artifact**: the docs describe them as engine-owned, not calibrated quotes).

## Fix

- `src/farmbench/engine/apiary-quality.ts#assessHiveSiting`: either rename/repurpose `allowed`
  to `placementPermitted` with a documented always-true policy, or set it false for
  `stock_route`/`water_point` and let `manage_bees place` refuse with `SITING_HAZARD`.
- `src/farmbench/engine/bees.ts` (notice code mapping): add a distinct `HIVE_SPRAYER_HAZARD`
  code for `SITING_SPRAYER_ROUTE` and register it in `src/farmbench/tools/tool-codes.ts`.
