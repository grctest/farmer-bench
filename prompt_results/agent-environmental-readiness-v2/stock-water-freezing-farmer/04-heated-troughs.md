# Stage 4 - Heated troughs

`checkStockWater`, `installTroughHeater`, and whether the heater actions
actually mutate water state.

## What works

- `installTroughHeater` (`water-operations.ts:514-547`) is a real mutation:
  it validates the herd, refuses duplicates and a 16-slot cap, charges 3,500
  cents to `repairs`, appends the herd id to `waterOps.heatedTroughs`, and the
  registry action also stamps `waterQuality.heated: true` and
  `frozenFraction: 0` (`tools/registry/water-operations.ts:186-214`).
- `checkStockWater` (`water-operations.ts:549-623`) records a
  `StockWaterRecord` (bounded to 24), posts a `STOCK_WATER_FROZEN` notice, and
  returns `clear`, `frozenFraction` and the charge in tool data.
- `manage_water_ops action:status` exposes trough checks, heated troughs and
  alerts (`tools/registry/water-operations.ts:346-405`).
- `waterSystemStatus` honours the water-ops list, a paddock heater and a
  same-day clear stamp (`water-operations.ts#stockWaterHeated`, 167-182).

## What is broken or missing

1. **The paid round does not reach the tick.** `checkStockWater` charges
   600 cents of ice-breaking when the trough is frozen, but the tick's heater
   predicate is only `herd.waterQuality.heated === true ||
   heatedTroughs.includes(herd.id)` (`livestock-tick.ts:816`,
   `livestock-tick-helpers.ts:206-207`). The 600-cent round changes notices and
   tool data, not the night's drinkable share. Severity: High.
2. **Three heating authorities.** `stockWaterHeated` (water-operations)
   includes any heated paddock and the same-day clear stamp;
   `effectiveWaterHeated` (`livestock-husbandry.ts:727-737`) includes the herd
   flag, paddock heaters and the water-ops list; the tick's inline boolean
   includes only the herd flag and the water-ops list. A heated paddock
   therefore satisfies rotation but not the tick, and `stockWaterHeated` heats
   every herd from any paddock. Severity: High.
3. **Heater economics are degenerate.** `waterQuality.heated` is never cleared
   (`livestock-tick.ts:316-324` only rewrites `frozenFraction`; thaw at
   `registry-livestock.ts:2293-2331` sets `heated: true` permanently for 1,800
   cents). The heater has no operating cost, no uninstall action, and
   `heatedTroughs` is append-only (`water-operations.ts:543`; only the
   invariant at `state/invariants-extra.ts:1218` checks the cap), so sold or
   dead herds keep slots. Severity: Medium.
4. **The trough round does not update the observed water state.** No
   `waterQuality.frozenFraction` write exists in `checkStockWater`; the
   observation keeps showing the last night's fraction.

## Fixes

- Pass `state`, the clock day and the seed into the tick and use one
  `waterSystemStatus(...).heaterEffective` (or an extended
  `effectiveWaterHeated` that includes the clear-day ordinal) for both the
  reserve fraction and `waterAvailabilityForHerd`.
- Make `heated` day-scoped for thaw/fill, add a published nightly utilities
  cost per active trough and an `uninstall` action, and prune
  `heatedTroughs` against live herd ids.
- Write the round's frozen fraction (and a day-scoped thaw) into the herd's
  water state.
- Replace the "any paddock" branch with a paddock-to-herd lookup.
