# Stage 2 — Siting score

**Prompt requirement:** are `assessHiveSiting`, `SITING_STOCK_HAZARD` and `SITING_SPRAYER_ROUTE` penalties real and visible?

## What works

- `assessHiveSiting(siteKind, {neighbourDistanceKm?})` returns a structured `HiveSitingAssessment` (`src/farmbench/engine/apiary-quality.ts:560-671`):
  - `stock_route` → `SITING_STOCK_HAZARD`, 1.5 colony health/day, 1.0 herd health/day, `hazardFactor 0.25`.
  - `water_point` → `SITING_WATER_HAZARD`, 1.5 colony health/day, 0.6 herd health/day, `hazardFactor 0.2`.
  - `spray_adjacent` → `SITING_SPRAYER_ROUTE`, 0.375 colony health/day, `hazardFactor 0.15 × proximity`, `driftExposureFactor = proximity`.
  - safe `yard`/`near_bloom` → `SITING_OK`, zero costs.
- The tick applies these: per-tick colony health debit `siting.colonyHealthPerDay/4` and herd health `herdHealthPerDay/4`, nectar and `forageWeather` multiplied by `(1 - sitingHazard)`, `valueCents` multiplied by `(1 - sitingHazard)`, plus `HIVE_STOCK_HAZARD`/`HIVE_WATER_HAZARD` notices (`src/farmbench/engine/bees.ts:909-1018,1155-1173`).
- The prior "water-point hazard absent" gap is resolved: `SITING_WATER_HAZARD` is a live code (this differs from the old audit).
- Design intent [[lat.md/livestock#Apiary]] (site quality graded by `assessHiveSiting`, unplanned moves cost health) is accurate for the engine.

## What is broken / missing for an AI agent

- The score is **invisible before commitment**: `assessHiveSiting` has no registered tool (grep across `src/farmbench/tools` finds only a schema arg key named `driftDepositionFactor`, not the helper), and observation only shows the realized `sitingHazardFactor` after placement.
- `SITING_STOCK_HAZARD`/`SITING_WATER_HAZARD` are reachable only by passing `siteKind: 'stock_route'|'water_point'` through `parseHiveBriefing` on `manage_bees place` (`registry-apiary-upkeep.ts:34-91` → `registry-livestock-bees-actions.ts:162-169`). The `manage_bees` tool description (`tools/livestock/apiary.ts:38-40`) lists only "place, split, feed, treat, requeen, harvest…" and never mentions `siteKind` or hazardous sites, so an agent reading the tool catalog cannot discover them.
- `nearestSensitiveNeighbour` distance only changes the sprayer-route penalty; stock/water hazards are fixed regardless of where the neighbour is, so the "score against sensitive neighbours" framing is only partially modeled.

## How to fix

1. Register `assess_hive_siting` (or add `action:'score_site'` to `manage_bees`) returning the pure assessment for any candidate site.
2. Document `siteKind` and the five `HIVE_SITE_KINDS` in the `manage_bees` description and add an enabling hint from `apiary:siting`.
3. Make neighbour proximity a factor in all hazard codes, not just sprayer route, if the design intends neighbour-sensitive scoring.
