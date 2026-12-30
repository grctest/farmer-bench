# 02 — Siting score

## Scope

`assessHiveSiting`, `SITING_STOCK_HAZARD`, `SITING_SPRAYER_ROUTE` (and `SITING_WATER_HAZARD`): are the stock-route and sprayer-route penalties real, computed, calibrated and visible?

## Design intent

- `lat.md/livestock.md` — site quality is graded by `assessHiveSiting`.
- `lat.md/community-welfare.md` — `nearestSensitiveNeighbour` targets the affected neighbour; neighbour distance is the community proximity input.
- `lat.md/weather.md` / `lat.md/compliance-trade.md` — monitored drift and spray setback rules.

## Source map

- `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` — the scoring function.
- `src/farmbench/engine/apiary-quality.ts#neighbourProximity` — proximity clamp `clamp(1 - d/5, 0.2, 1)`.
- `src/farmbench/engine/bees.ts:1280-1300` — settlement cadence: `nearestSensitiveNeighbour` → `assessHiveSiting(seam.siteKind)`.
- `src/farmbench/engine/bees.ts:1460-1505, 1643` — hazard applied to health, herd health and `sitingHazardFactor`.
- `src/farmbench/tools/registry/quotes.ts#assessHiveSitingTool` — read-only candidate assessment.
- `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#parseHiveBriefing` — accepts `siteKind` against `HIVE_SITE_KINDS`.

## Score table (runtime-probed values at seed 1, neighbour distance 0.4 km)

| siteKind | code | hazardFactor | colonyHealthPerDay | herdHealthPerDay | driftExposureFactor |
|---|---|---|---|---|---|
| yard / near_bloom | `SITING_OK` | 0 | 0 | 0 | 0 |
| stock_route | `SITING_STOCK_HAZARD` | 0.25 × proximity | 1.5 | 1.0 | 0 |
| water_point | `SITING_WATER_HAZARD` | 0.20 × proximity | 1.5 | 0.6 | 0 |
| spray_adjacent | `SITING_SPRAYER_ROUTE` | 0.15 × proximity | 0.375 | 0 | proximity |

Because the nearest sensitive neighbour is the creek at 0.4 km, `proximity = 1 - 0.4/5 = 0.92` → stock 0.23, water 0.184, sprayer 0.138. At 10 km the proximity floor is 0.2 → 0.05 / 0.04 / 0.03.

## What works

- The three hazard codes are real, distinct and exported; all are applied by the settlement tick. Stock-route emits `HIVE_STOCK_HAZARD`, water-point emits `HIVE_WATER_HAZARD`, and a spray-adjacent site reuses the `HIVE_STOCK_HAZARD` notice code (there is no `HIVE_SPRAYER_ROUTE` notice code).
- The hazard factor is applied both to nectar flow (`(1 - sitingHazard)` in the honey formula) and to hive `valueCents`.
- `assess_hive_siting {}` returns the full assessment plus the nearest sensitive neighbour.
- `manage_bees place` with `siteKind: 'stock_route'` (or `site_kind`) sets a seam and the hazard materialises on the next tick (`runtime-probed`: 0.23 after one day).

## What is broken or missing for an AI agent

1. **[High] The candidate scorer cannot score candidates.** `assess_hive_siting` rejects `siteKind`, `site_kind`, `neighbourDistanceKm` and `distanceKm`, so an agent cannot see `SITING_STOCK_HAZARD` / `SITING_SPRAYER_ROUTE` before committing a colony. Only calling with no arguments works, and it always evaluates `yard`.
2. **[High] The placement path skips the score.** `manageBeesPlace` writes `entry.placement` but never writes `apiarySeams.siteKind`. Settlement only calls `assessHiveSiting` when `seam.siteKind` exists (`src/farmbench/engine/bees.ts:1280`). A plain `place site: 'spray_adjacent'` therefore produces no `SITING_SPRAYER_ROUTE`; the only remaining signal is a fallback `0.15 * driftExposure` in `bees.ts:1340`, which itself is zero unless a spray order is currently active. Stock-route and water-point hazards are only reachable through the hidden `siteKind` briefing field.
3. **[Medium] Hazard magnitudes are provisional and semantically odd.** The constants (1.5 / 1.0 / 0.25, 0.375 / 0.15, 0.6 / 0.2) have no calibration note and are scaled by *neighbour proximity* rather than by stock traffic or sprayer frequency. A stock route 10 km from a neighbour is less hazardous than one 0.4 km away, which is not mechanically justified.
4. **[Medium] The score is a caller label, not landscape truth.** Nothing in the engine derives `siteKind` from the field, water features, lanes or spray orders; the caller simply asserts it. `waterCheckPassed` and `standPlanId` are likewise caller booleans/ids.
5. **[Medium] Health component is neutralised.** `updateColony` recovers +1 health per tick (`src/farmbench/engine/bees.ts:453-455`), i.e. +4/day, while the worst siting debit is 1.5/day. In the 365-day probe the stock-route colony ends at 99.13 health vs 99.50 for yard — the hazard is a honey/value tax, not a lethal one.

## Fix

- Fix the `assess_hive_siting` `inputSchema` (see `findings-and-fixes.md` HS-02).
- In `manageBeesPlace` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`), persist `siteKind` from the chosen `site` and write a seam for every placement (and in `bees.ts:1280`, fall back to `entry.placement` when the seam has no `siteKind`). Add a regression test through the dispatcher (`place site=spray_adjacent` → next-tick hazard > 0).
- Calibrate the magnitudes and replace the neighbour-proximity scaling for `stock_route` / `water_point` with a traffic or water-feature factor; publish the calibration in `lat.md/livestock.md`.
- Derive `siteKind` from state (adjacent spray orders, water bodies/`distanceToWaterM`, neighbouring pasture) instead of trusting a caller label.
- If "lethal" is the intent, make the health debit additive to recovery or introduce a mortality/threshold effect at sustained high hazard.
