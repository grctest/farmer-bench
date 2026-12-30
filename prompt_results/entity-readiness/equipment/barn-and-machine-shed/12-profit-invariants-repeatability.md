# Profit, invariants and repeatability.

## Scope

Reconcile a fixed-seed 365-day year through construction, stocking and lay-up labour, storm and flood damage, repair and protection, capacity loss, condition-driven resale and any insurance settlement. Repeat a second year to prove condition, storm memory and capacity failure are durable, and prove guard paths fail safely (overstock, storm, flood, broken structure).

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Tick boundary | `src/farmbench/engine/tick.ts#runTick` runs the 16 canonical systems per phase and validates invariants | source-verified | Passes |
| Structures survive the tick | `structures` is a top-level `FarmState` array; no system rebuilds it (only targeted writes) | source-verified | Passes |
| Persisted memory | `condition`, `stormDamagePct`, `lastStormDamageDay`, `cause`, `floodProtected*`, construct stamps are persisted on the structure record | source-verified | Passes |
| Capacity failure durable | `barnCapacityLossHead` recomputes from `structure.condition` every call | source-verified | Passes |
| Layout occupancy durable | `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex` persisted | source-verified | **Year-boundary defect (F-BMS-03)**: `laidUp` is never cleared and occupancy ignores the year |
| Receivables | structures carry no receivables; the only related charges (`SANDBAGGING_COST_CENTS`, `MACHINE_LAY_UP_COST_CENTS`) are cash-settled immediately | source-verified | Passes |
| Insurance settlement | `src/farmbench/engine/non-crop-insurance.ts` supports `assetClass === 'structure'`, prices from `structure.resaleValueCents`, and requires a recorded loss | source-verified | Passes at source level; not probed |
| Year boundary | No reset of structure records; wear continues (0.5 / 30 days) | source-verified | Passes |
| Second-year repeatability of lay-up | `layUpProtectionActive` expires correctly but the occupancy counter does not, so the Night pass cannot re-cover an expired machine | source-verified | **Fails** |
| Guard paths fail safely | overstock → `HOUSING_FULL`; storm/flood → notices only; broken structure → `SHED_FAILED` / `HOUSING_FULL`; double sale → `UNKNOWN_STRUCTURE` | source-verified + committed-artifact | Passes except the sale-with-herd path (F-BMS-01) |

## Source-derived economics (no simulation)

| Item | Value | Basis |
|---|---|---|
| Opening full-condition basis | barn 3 571 429c / shed 2 857 143c | `resaleValueCents * 100 / condition` stamped by `applyStructureConditionWrite` at seed |
| Opening sale (condition 70) | barn net 2 410 000c / shed net 1 925 000c | gross × (1 − 3%) − 15 000 |
| Rebuild cost | barn 2 000 000c + 40 owner-hours / shed 1 600 000c + 32 h | `STRUCTURE_BUILD_SPECS` |
| Repair per 25 points | barn 892 857c / shed 714 286c | `basis * gain / 100` |
| Full restore 0 → 100 | ≥ 3 crop years (max +35/yr: +10 construct, +25 repair) | `applyStructureConstruction` year guard + `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT` |
| Lay-up | 8 500c per machine per year, 15 slots | `MACHINE_LAY_UP_COST_CENTS`, `SHED_SQ_FT_PER_IMPLEMENT = 200` |
| Flood protection | 0c inside a flood window, 25 000c outside, consumed by one exposure night | `SANDBAGGING_COST_CENTS`, `floodProtectionActive` |
| Structure wear | 6 points/year (0.5 × 12 monthly ticks) | `structuresWearNight` |
| One severity-1 storm | −40 condition on both structures | `MAX_STORM_STRUCTURE_DAMAGE_PCT` |
| One severity-1 flood | −15 condition on both structures | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` |

## Technical support vs economic viability

- **Technical support**: mostly present and wired, with the defects catalogued in `findings-and-fixes.md`. No harness-fault path was found from reading the four named entry points (`runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`) — but this is source-only.
- **Economic viability**: **not established**. Generic reference profitability does not prove these two structures are profitable, and no fixed-seed 365-day run was executed. Source arithmetic shows the storm catalogue (`storm` annual probability 0.35 at severity `high`, plus derecho/blizzard/winter_storm/wind) can strip 40 points from both structures at once, a repair first needs a 3 000 000c / 1 575 000c loader, and a full 0→100 restore takes three crop years. That is a hypothesis, not a measured result.

## Status

- Evidence class: `source-verified` + committed-artifact
- Runtime probe: not performed
- Outcome: **partially functional**; economic viability **not verifiable**
