# Stage 2 - Shock rolling

Does `rollSupplyShocks` draw seeded shocks from the catalog on a live caller?

**Verdict: Fully functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Definition | seeded annual lottery, one draw per definition | `src/farmbench/engine/supply-shocks.ts:237-255` |
| Live caller | `advanceSupplyShocks` calls it once per new year index | `supply-shocks.ts:289-300` |
| System entry | `createSupplyShockSystem` -> `advanceSupplyShocks` | `supply-shocks.ts:351-376` |
| Season wiring | `supplyShocks: createSupplyShockSystem({...})` | `src/farmbench/engine/systems.ts:105-112` |
| Enablement | `shocksEnabled = true` (always a scored system) | `systems.ts:95` |
| Catalog | 6 definitions loaded and cross-referenced | `src/farmbench/catalog/supply-shocks.ts:14`, `loader.ts:457`, `data/supply-shocks/shocks.json:3-106` |
| Determinism | `uniform(seed,'supply.shocks',absoluteDay,...)` | `supply-shocks.ts:246-252` |

## Trace

Each tick system passes `context.completedClock` and `systemSeed(context)` into
`advanceSupplyShocks`. On the first tick of a new `yearIndex` it calls
`rollSupplyShocks` with day 1, then creates a record for every definition whose
seeded draw is below `annual_probability * frequencyMultiplier`. Duplicate active
shock ids are skipped. `lastUpdateYearIndex` makes the roll once per year.

## What works

- Real live caller, real catalog input, deterministic stream addressing.
- `frequencyMultiplier` comes from `runConfig.shockFrequencyMultiplier` when not
  passed explicitly (`supply-shocks.ts:290-293`).

## What is broken / risky

- The roll only evaluates on day 1 of a year. A 365-day run started mid-year
  still rolls on its first tick (day != 1) because only `yearIndex` is compared;
  the draw key uses `absoluteDay(yearIndex, 1)`, so the seeded odds are always the
  year-opening odds regardless of the actual start day. This is deterministic but
  means a late-start run inherits full-year shock odds. Low.

## Fix

Document the day-1 convention in `rollSupplyShocks`, or key on the actual clock day
if mid-year starts are meant to have partial-year odds.

## Evidence class

source-verified; fixed-seed outcome not re-probed.
