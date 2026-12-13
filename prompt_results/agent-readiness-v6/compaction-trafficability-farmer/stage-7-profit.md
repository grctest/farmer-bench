# Stage 7 - Profit

Goal: reconcile waiting, lost work windows, drainage capital/repair, tillage, fuel/wear, compaction drag and yield against terminal NAV; repeat a wet-spell/reopen cycle and cross a year boundary. Technical support and economic viability are separate.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365-day horizon. No probe run: runtime not re-probed, no seed-level profit claimed.

## Evidence matrix (technical support)

| Effect | Settlement symbol | Result | Class |
|---|---|---|---|
| Waiting | paused work orders / closed windows (`workWindowGate`, carry-over) | no cash while waiting; lost calendar time | source-verified |
| Lost work window | `assessWorkWindow` statuses | delayed operations, late-planting discounts | source-verified |
| Drainage capital | `installTile` posts the install cost | cash out, then daily drainage | source-verified |
| Drainage repair | `repairTileBlowout` work order cost | cash out on a blowout | source-verified |
| Tillage | fuel/wear per completed order (`scheduler/index.ts#postWorkOrderCosts`) | operating cost | source-verified |
| Override | extra mud wear/fuel (`scheduler/index.ts:2477-2490`) | priced force-through | source-verified |
| Compaction drag | `compactionUplift` -> compaction -> `compactionYieldFactor` (floor 0.75) -> yield | yield loss | source-verified |
| Yield return | `src/farmbench/engine/yield.ts#yieldPotential`, harvest settlement | production | source-verified |
| NAV | `src/farmbench/engine/scoring.ts#computeNav` | fields, structures, cash marks | source-verified |
| Year boundary | absolute-day ordinals for windows and drainage stamps (`src/farmbench/core/calendar.ts#absoluteRunDay`) | survives rollover | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | bounded field/soil state | source-verified |

## Repeat cycle

A wet spell -> wait -> drain -> reopen -> work cycle repeats as weather draws repeat, and drainage persists across the year boundary. No runtime evidence proves a second cycle completes without a harness fault; **not re-probed**.

## Economic viability

Source-derived: waiting costs nothing in cash but delays operations; drainage costs capital plus repairs but reopens fields; tillage and overrides burn fuel/wear; compaction costs up to 25% of yield. Whether the cautious schedule pays on seed `1` is **not established** and requires an authorized fixed-seed run.

## Verdict

Technical support: wired and reconcilable (source-verified). Economic result: **not established**.
