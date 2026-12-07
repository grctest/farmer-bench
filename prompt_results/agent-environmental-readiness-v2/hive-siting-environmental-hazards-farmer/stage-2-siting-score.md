# Stage 2 — Siting score

Are `SITING_STOCK_HAZARD` and `SITING_SPRAYER_ROUTE` real, calibrated and
visible?

## Verdict: Fully functional (scoring)

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `assessHiveSiting` (`src/farmbench/engine/apiary-quality.ts:750`) |
| Reachable | Yes | Called by tool (`quotes.ts:1155`) and daily system (`src/farmbench/engine/bees.ts:1105`) |
| Executed | Yes | Branch per site kind |
| Effective | Yes | Non-zero `hazardFactor`, `colonyHealthPerDay`, `herdHealthPerDay` |
| Observable | Yes | Returned in tool data and persisted as `sitingHazardFactor` (`bees.ts:1433`) |
| Settled | Yes | Fed into nectar flow (`bees.ts:1220`) and forage (`bees.ts:1233`) |
| Repeatable | Yes | Pure |

## Per-stage trace

- `stock_route`: `hazardFactor 0.25*proximity`, colony 1.5/day, herd 1/day
  (`apiary-quality.ts:756-766`).
- `water_point`: `0.2*proximity`, colony 1.5/day, herd 0.6/day
  (`apiary-quality.ts:768-779`).
- `spray_adjacent`: `0.15*proximity`, colony 0.375/day, `driftExposureFactor =
  proximity` (`apiary-quality.ts:780-791`).
- Proximity is `max(0.2, min(1, 1 - distanceKm/5))` (`apiary-quality.ts:804-812`).
- Daily system applies `colonyHealthPerDay/4` per tick and accumulates
  `herdHazardPerTick` (`bees.ts:1260-1289`).
- Notices: `HIVE_WATER_HAZARD` / `HIVE_STOCK_HAZARD` emitted per colony-day
  (`bees.ts:1276-1289`).

## What works

Penalties are computed, distinct per site, scaled by neighbour proximity, and
consumed by the simulation. Stock-route siting is deliberately flagged, not
blocked (`allowed: true`), per the comment at
`src/farmbench/tools/livestock/registry-apiary-upkeep.ts:115-118`.
