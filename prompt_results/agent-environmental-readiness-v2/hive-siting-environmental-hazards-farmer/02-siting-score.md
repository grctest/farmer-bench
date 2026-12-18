# Stage 2 — Siting score

Question: are the stock-route and sprayer-route penalties real, calibrated and visible?

## What works

- **source-verified** `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` (`:802-854`)
  returns a structured `HiveSitingAssessment` (`:719-736`) for four outcomes over five site
  kinds (`HIVE_SITE_CONSTRAINTS`, `:707-713`):
  - `stock_route` → `SITING_STOCK_HAZARD`, colony 1.5/day, herd 1.0/day,
    `hazardFactor 0.25 × proximity`.
  - `water_point` → `SITING_WATER_HAZARD`, colony 1.5/day, herd 0.6/day,
    `hazardFactor 0.2 × proximity`.
  - `spray_adjacent` → `SITING_SPRAYER_ROUTE`, colony 0.375/day, herd 0,
    `hazardFactor 0.15 × proximity`, `driftExposureFactor = proximity`.
  - `yard`/`near_bloom`/anything else → `SITING_OK`, all zero.
- **source-verified** the assessment is consumed at settlement
  (`src/farmbench/engine/bees.ts:1181-1190`, `:1352-1392`): colony health is debited
  `colonyHealthPerDay / 4`, herd health `herdHealthPerDay / 4`, and a per-colony-day hazard
  notice is emitted. The hazard also cuts nectar flow (`:1294-1304`), forage weather
  (`:1325`) and hive value (`:1550-1556`).

## What is broken or missing

- **source-verified** `allowed` is `true` on every branch (`apiary-quality.ts:810, 822, 834,
  845`) and is never read anywhere in `src/farmbench` — a dead field whose name implies a
  refusal the engine never applies. (Carried finding F5.)
- **source-verified** the notice mapping checks only `SITING_WATER_HAZARD`
  (`bees.ts:1384-1387`); `SITING_SPRAYER_ROUTE` is emitted as `HIVE_STOCK_HAZARD`, so a
  sprayer-route hazard is mislabelled as livestock. (Carried finding F4.)
- **source-verified** one proximity scalar drives all three hazards
  (`neighbourProximity`, `:856-864`, `max(0.2, min(1, 1 - km/5))`). The water-point hazard is
  therefore scaled by distance to the nearest *sensitive neighbour*, not by distance to water
  or livestock; the stock hazard is scaled the same way even though its herd debit is
  constant. The 5 km decay and the 0.2 floor are unpublished in the tool schema.
- **source-verified** no caller can reach `stock_route` or `water_point` through the
  documented `site` argument: `isApiaryPlacement` admits only the three placements
  (`bees.ts:174`, `:190-194`) and both handlers validate `site` with it
  (`registry-livestock-bees-actions.ts:114-123`, `:1236-1242`). The only way in is the
  separate, undocumented `siteKind` briefing argument (`registry-apiary-upkeep.ts:39, 54, 88`).
- **source-verified** the magnitudes are engine literals with no calibration band; the only
  apiary band is `apiary-surplus-honey` (`src/farmbench/validity/calibration.ts:1170-1177`),
  and no test pins a siting magnitude: the closest checks are
  `tests/unit/engine/bees-w7-environmental.test.ts:225` (hazard `> 0`) and the relative
  health trail in `tests/unit/engine/apiary-hive-management.test.ts:198-203`.

## Fix

- `src/farmbench/engine/apiary-quality.ts#assessHiveSiting`: rename `allowed` to
  `placementPermitted` and document the always-true policy, or use it in the handlers.
- `src/farmbench/engine/bees.ts` (notice code): emit a distinct `HIVE_SPRAYER_HAZARD` for
  `SITING_SPRAYER_ROUTE` (no central notice-code registry exists; the code is a free string on
  the notice, so no `tool-codes.ts` entry is needed).
- Unify the site vocabulary (see [stage 4](04-placement-relocation.md)): validate `site`
  against `HIVE_SITE_KINDS` and drop the parallel three-value placement enum.
- Scale the water hazard by a water/livestock distance (see
  [stage 3](03-water-and-neighbours.md)) instead of the sensitive-neighbour scalar.
- Publish the 5 km decay and floor, or remove the floor (carried F6), and add a
  `CALIBRATION_BANDS` row or a pinned constant test for 0.25/0.2/0.15.
