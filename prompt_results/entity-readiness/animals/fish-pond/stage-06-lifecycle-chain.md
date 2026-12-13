# Stage 6 - Lifecycle timing

## Verdict

**Partially functional.** The intended chain exists end to end and the harvest step requires a stocked pond, an active work order and some growth. Two Low defects: the harvest work order can be booked for an unstocked/unready/out-of-season pond (FP-11), and a stale `stockedYearIndex` lets a harvested pond be restocked out of season (FP-08).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Chain | `build_fish_pond` -> `stock_fish_pond` -> Night `advanceAquacultureNight` -> `create_fish_harvest_work_order` -> `harvest_fish_pond` -> `sell_fish` (+ `manage_fish_pond` care/aerate/treat/repair) | `crop-animal-expansion.ts` | source-verified |
| Prerequisites | Stock requires a built pond; harvest requires `fingerlings`, stocked year/day, in-season, an active harvest order on the pond field, and `growthDays > 0` | `stockFishPond`, `harvestFishPond` | source-verified |
| Too early | Growth factor < 1 lowers pounds; below 120 days grade is capped: `< 60` days forces C, `< 120` can force B | `harvestFishPond` | source-verified |
| Too late | Past maturity the pond keeps running Nights: 0.5%/day mortality compounds and the season can close before harvest; status publishes `daysPastMaturity` and a late-harvest mortality estimate | `fishPondStatus`, `advanceAquacultureNight` | source-verified |
| Timing visibility | Status publishes `growthDays`, `daysRemaining`, `harvestReady`, season bounds and growth target | `fishPondStatus` | source-verified |
| Work order | `createFishHarvestWorkOrder` books a proposed `harvest` order with `effectData {kind: harvest_crop, cropId: fish}`; activation binds a machine and operator; the scheduler skips crop settlement for fish orders | `createFishHarvestWorkOrder`, `src/farmbench/engine/scheduler/index.ts` | source-verified |
| **Work-order gap** | Order creation checks only that the pond and field exist; it does not require a stocked pond, readiness, or season, so an order can be booked that harvest will later refuse | `createFishHarvestWorkOrder` | source-verified (FP-11) |
| **Restock gap** | Harvest leaves `stockedYearIndex`/`stockedDay` on the pond; `pondActionInSeason` treats any pond with a stocked year in the past as a legal carry-over, so a harvested pond can be restocked before day 60 in the next year | `harvestFishPond`, `pondActionInSeason`, `stockFishPond` | source-verified (FP-08) |
| Rollback | A harvest refused for maturity/season/order leaves pond, inventory and work order unchanged; a successful harvest marks the order complete and clears the pond's grow-out fields | `harvestFishPond` | source-verified |
| Horizon | Season 60-330 (271 days) exceeds the 120-day growth window | source arithmetic | source-verified |

## Trace

The chain is complete and conserves state at each step. Timing is the interesting part: the engine rewards waiting exactly 120 days (full pounds, uncapped grade) and penalizes early harvest twice (fewer pounds and a grade cap) and late harvest once (mortality). The work-order step is a scheduler order rather than a bespoke pond order, which is why the fish settlement is explicitly skipped in the scheduler; the cost is that order creation is permissive while harvest is strict.

## Findings

- **FP-08 (Low)** - stale stocked date permits off-season restocking.
- **FP-11 (Low)** - harvest work order creation does not check stocked/ready/season.
